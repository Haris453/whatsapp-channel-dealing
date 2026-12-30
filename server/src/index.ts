// AH WhatsApp Channel Dealing — standalone Node server.
// Serves the built client (dist/client) and POST /actions {action, args},
// dispatching to the same action handlers as the live website, backed by
// a local SQLite file (data/app.db by default).

import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { pbkdf2Sync, randomBytes } from "node:crypto";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
// The drizzle better-sqlite3 driver imports a native module, so the
// session/db are constructed directly with our node:sqlite shim as client.
import { BetterSQLiteSession } from "drizzle-orm/better-sqlite3/session";
import { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";
import { SQLiteSyncDialect } from "drizzle-orm/sqlite-core";
import { createTableRelationsHelpers, extractTablesRelationalConfig } from "drizzle-orm/relations";
import { ZodError } from "zod";
import { Actions } from "./actions";
import * as schema from "./schema";
import type { Ctx } from "./runtime";

// Load .env (simple KEY=VALUE lines) if present; real environment
// variables from the hosting panel always win.
const ROOT_DIR = dirname(fileURLToPath(import.meta.url));
try {
  for (const line of readFileSync(join(ROOT_DIR, ".env"), "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
} catch {
  // no .env file — fine
}

const PORT = Number(process.env.PORT || 3000);
const DB_PATH = process.env.DATABASE_PATH || join(ROOT_DIR, "data", "app.db");
mkdirSync(dirname(DB_PATH), { recursive: true });

// Node's built-in node:sqlite is wrapped to look like better-sqlite3,
// so no native module is needed — only Node.js itself.
class SqliteShim {
  private db: DatabaseSync;
  constructor(path: string) { this.db = new DatabaseSync(path); }
  exec(sql: string) { this.db.exec(sql); }
  pragma(sql: string) { try { this.db.exec(`PRAGMA ${sql}`); } catch {} }
  prepare(sql: string) {
    const stmt = this.db.prepare(sql);
    const wrap = {
      run: (...params: unknown[]) => stmt.run(...(params as never[])),
      get: (...params: unknown[]) => stmt.get(...(params as never[])),
      all: (...params: unknown[]) => stmt.all(...(params as never[])),
      raw: () => { stmt.setReturnArrays(true); return wrap; },
    };
    return wrap;
  }
  transaction(fn: (...args: unknown[]) => unknown) {
    const run = (...args: unknown[]) => {
      this.db.exec("BEGIN");
      try { const r = fn(...args); this.db.exec("COMMIT"); return r; }
      catch (e) { try { this.db.exec("ROLLBACK"); } catch {} throw e; }
    };
    return Object.assign(run, { deferred: run, immediate: run, exclusive: run });
  }
}
const sqlite = new SqliteShim(DB_PATH);
sqlite.pragma("journal_mode = WAL");
sqlite.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  is_admin INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS listings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price_pkr INTEGER NOT NULL DEFAULT 0,
  followers TEXT NOT NULL DEFAULT '',
  badge TEXT NOT NULL DEFAULT '',
  channel_link TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  is_sample INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  items_json TEXT NOT NULL,
  total_pkr INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sell_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  channel_name TEXT NOT NULL,
  channel_link TEXT NOT NULL DEFAULT '',
  followers TEXT NOT NULL DEFAULT '',
  asking_price_pkr INTEGER NOT NULL DEFAULT 0,
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new',
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS blog_posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  tag TEXT NOT NULL DEFAULT 'Guide',
  image_url TEXT NOT NULL DEFAULT '',
  is_sample INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS gallery (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS popup_settings (
  id INTEGER PRIMARY KEY,
  enabled INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL DEFAULT '',
  body_text TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  button_text TEXT NOT NULL DEFAULT '',
  button_link TEXT NOT NULL DEFAULT ''
);
`);

// Add columns to databases created before channel links / image uploads.
for (const stmt of [
  "ALTER TABLE listings ADD COLUMN channel_link TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE listings ADD COLUMN image_url TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE blog_posts ADD COLUMN image_url TEXT NOT NULL DEFAULT ''",
]) { try { sqlite.exec(stmt); } catch {} }

// Legacy sample copy cleanup: older databases may still hold sample text
// that referenced the admin panel. Strip those hints from public copy.
try {
  sqlite.exec(`
    UPDATE listings SET description = replace(replace(replace(description,
      'Admin panel se apni asal channel listing lagayein', 'the real listing will be added soon'),
      'Admin panel se replace karein', 'the real listing will be added soon'),
      'Admin panel se asal rates lagayein', 'final rates will be added soon');
    UPDATE popup_settings SET body_text = replace(body_text,
      'Admin panel se apna ad lagayein', 'the real advertisement will be added soon');
  `);
} catch {}

const dialect = new SQLiteSyncDialect();
const tablesConfig = extractTablesRelationalConfig(schema, createTableRelationsHelpers);
const relationalSchema = { fullSchema: schema, schema: tablesConfig.tables, tableNamesMap: tablesConfig.tableNamesMap };
const session = new BetterSQLiteSession(sqlite as never, dialect, relationalSchema as never, {});
const db = new BaseSQLiteDatabase("sync", dialect, session, relationalSchema as never);
const ctx: Ctx = {
  db: () => db as never,
  invalidateQueries: () => {},
};

const clientDir = join(ROOT_DIR, "dist", "client");

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
};

function sendJson(res: import("node:http").ServerResponse, status: number, body: unknown) {
  const text = JSON.stringify(body);
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(text);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || "/", "http://localhost");

  if (req.method === "POST" && url.pathname === "/actions") {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 6_000_000) req.destroy(); // allows a 2 MB uploaded image (base64)
    });
    req.on("end", async () => {
      try {
        const { action, args } = JSON.parse(raw || "{}") as { action?: string; args?: unknown };
        const def = action ? (Actions as Record<string, (typeof Actions)[keyof typeof Actions]>)[action] : undefined;
        if (!def) return sendJson(res, 404, { error: "Unknown action" });
        const parsed = def.request.parse(args ?? {});
        const result = await def.handler(ctx, parsed as never);
        return sendJson(res, 200, result);
      } catch (err) {
        if (err instanceof ZodError) {
          const first = err.issues[0];
          return sendJson(res, 400, { error: first?.message || "Invalid request. Please check the details you entered." });
        }
        const message = err instanceof Error ? err.message : "Server error";
        return sendJson(res, 400, { error: message });
      }
    });
    return;
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    return sendJson(res, 405, { error: "Method not allowed" });
  }

  // Static client files with SPA fallback to index.html.
  const safePath = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, "");
  let filePath = join(clientDir, safePath);
  if (!filePath.startsWith(clientDir) || !existsSync(filePath) || statSync(filePath).isDirectory()) {
    filePath = join(clientDir, "index.html");
  }
  try {
    const body = readFileSync(filePath);
    res.writeHead(200, {
      "content-type": MIME[extname(filePath)] || "application/octet-stream",
      "cache-control": filePath.endsWith("index.html") ? "no-cache" : "public, max-age=31536000, immutable",
    });
    res.end(req.method === "HEAD" ? undefined : body);
  } catch {
    sendJson(res, 500, { error: "Website files were not found. Please rebuild the site and try again." });
  }
});

// Owner setup / recovery code. If ADMIN_SETUP_CODE is set in the hosting
// environment, that private value is the code (never printed here). If it
// is not set, the server generates a code, saves it in
// data/admin-setup-code.txt, and prints it in the server logs on every
// start — on hosts with an ephemeral filesystem (for example Render's
// free tier) a fresh code is generated per deploy/restart, so always read
// the current code from the latest logs. The code activates admin access
// once, and afterwards serves as the owner password-recovery code for
// "Forgot owner password?" on /ah-admin-panel.
if (!process.env.ADMIN_SETUP_CODE) {
  try {
    const codeFile = join(ROOT_DIR, "data", "admin-setup-code.txt");
    mkdirSync(dirname(codeFile), { recursive: true });
    let code = "";
    try { code = readFileSync(codeFile, "utf8").trim(); } catch {}
    if (!code) {
      code = "AH-" + randomBytes(6).toString("hex").toUpperCase();
      writeFileSync(codeFile, code + "\n");
    }
    process.env.ADMIN_SETUP_CODE = code;
    console.log("");
    console.log("==================================================");
    console.log("  OWNER SETUP / RECOVERY CODE: " + code);
    console.log("  First time: open /ah-admin-panel, create the owner");
    console.log("  account, then enter this code to activate admin.");
    console.log("  Forgot the owner password? Use \"Forgot owner");
    console.log("  password?\" on /ah-admin-panel with this code.");
    console.log("  Keep it secret — never share it with anyone.");
    console.log("==================================================");
    console.log("");
  } catch {}
}

server.on("error", (err: NodeJS.ErrnoException) => {
  if (err.code === "EADDRINUSE") {
    console.log("");
    console.log("ERROR: Port " + PORT + " is already in use.");
    console.log("Another server instance may still be running.");
    console.log("Close the old terminal window, then start again.");
    process.exit(1);
  }
  throw err;
});

// Owner account status for the server logs ONLY (never exposed on the
// website or API): if the owner forgets which email address the admin
// account was created with, they can read it here in the hosting logs
// (on Render: your service, then Logs).
function logOwnerAccountStatus() {
  try {
    const row = sqlite
      .prepare("SELECT email FROM users WHERE is_admin = 1 ORDER BY id ASC LIMIT 1")
      .get() as { email?: string } | undefined;
    console.log("");
    console.log("==================================================");
    if (row?.email) {
      console.log("  OWNER ACCOUNT EMAIL: " + row.email);
      console.log("  Sign in at /ah-admin-panel with this email.");
      console.log("  Forgot the password? Use \"Forgot owner");
      console.log("  password?\" with your recovery code.");
    } else {
      console.log("  OWNER ACCOUNT: not created yet.");
      console.log("  Open /ah-admin-panel, create the owner account,");
      console.log("  then enter the setup code to activate admin.");
    }
    console.log("==================================================");
    console.log("");
  } catch {}
}

// Permanent owner seed from environment variables. On hosts with an
// ephemeral filesystem (for example Render's free tier) the SQLite file
// is wiped on every deploy/restart, which used to delete the owner
// account and make the owner password "incorrect". If OWNER_EMAIL and
// OWNER_PASSWORD are set in the hosting environment and no admin exists
// in the database, the owner/admin account is created automatically on
// start, so the same email + password keep working after every restart.
// The password is stored only as a PBKDF2 hash (same parameters as
// sign-up in actions.ts) and is never printed in the logs. If an admin
// already exists, nothing is changed. To change a forgotten owner
// password, update OWNER_PASSWORD in the hosting environment and
// redeploy/restart with a fresh database, or use the recovery code.
function seedOwnerFromEnv() {
  const email = (process.env.OWNER_EMAIL || "").trim().toLowerCase();
  const password = process.env.OWNER_PASSWORD || "";
  if (!email && !password) return;
  try {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) {
      console.log("OWNER SEED: OWNER_EMAIL / OWNER_PASSWORD are not valid");
      console.log("(valid email and a password of at least 6 characters");
      console.log("are required) — owner account was not created.");
      return;
    }
    const admin = sqlite
      .prepare("SELECT id FROM users WHERE is_admin = 1 LIMIT 1")
      .get() as { id?: number } | undefined;
    if (admin?.id) return; // an admin already exists — change nothing
    const salt = randomBytes(16).toString("hex");
    const passwordHash = pbkdf2Sync(password, Buffer.from(salt, "hex"), 120_000, 32, "sha256").toString("hex");
    const existing = sqlite
      .prepare("SELECT id FROM users WHERE email = ? LIMIT 1")
      .get(email) as { id?: number } | undefined;
    if (existing?.id) {
      // The email was registered as a normal user before the database was
      // wiped/promoted: make it the owner with the env password.
      sqlite
        .prepare("UPDATE users SET password_hash = ?, salt = ?, is_admin = 1 WHERE id = ?")
        .run(passwordHash, salt, existing.id);
    } else {
      const name = (process.env.OWNER_NAME || "Owner").trim().slice(0, 80) || "Owner";
      sqlite
        .prepare(
          "INSERT INTO users (name, email, password_hash, salt, is_admin, created_at) VALUES (?, ?, ?, ?, 1, ?)",
        )
        .run(name, email, passwordHash, salt, Date.now());
    }
    console.log("OWNER SEED: owner/admin account created from environment");
    console.log("variables for " + email + ". Sign in at /ah-admin-panel");
    console.log("with OWNER_EMAIL and OWNER_PASSWORD.");
  } catch {
    console.log("OWNER SEED: could not create the owner account from");
    console.log("environment variables. Check OWNER_EMAIL/OWNER_PASSWORD.");
  }
}
seedOwnerFromEnv();

server.listen(PORT, () => {
  console.log("==================================================");
  console.log("  AH WhatsApp Channel Dealing is running.");
  console.log("  Website: http://localhost:" + PORT);
  console.log("  Admin Panel (owner only): http://localhost:" + PORT + "/ah-admin-panel");
  console.log("  Press Ctrl+C in this window to stop the server.");
  console.log("==================================================");
  console.log(`Database: ${DB_PATH}`);
  logOwnerAccountStatus();
});
