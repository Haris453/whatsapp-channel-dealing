// AH WhatsApp Channel Dealing — standalone Node server.
// Serves the built client (dist/client) and POST /actions {action, args},
// dispatching to the same action handlers as the live website, backed by
// a local SQLite file (data/app.db by default).

import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
// drizzle ka better-sqlite3 driver native module import karta hai, is liye
// session/db seedha construct karte hain — client hamara node:sqlite shim hai.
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

// Node ke built-in node:sqlite ko better-sqlite3 jaisi shakal di gayi hai
// taake koi npm install / native module na chahiye ho. Sirf Node.js chahiye.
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

// Purani sample copy mein admin ka zikr tha — main website par wo hint
// nahi rehna chahiye, is liye mojooda database mein bhi saaf kar dein.
try {
  sqlite.exec(`
    UPDATE listings SET description = replace(replace(replace(description,
      'Admin panel se apni asal channel listing lagayein', 'asal listing jald lag jayegi'),
      'Admin panel se replace karein', 'asal listing jald lag jayegi'),
      'Admin panel se asal rates lagayein', 'asal rates jald lag jayenge');
    UPDATE popup_settings SET body_text = replace(body_text,
      'Admin panel se apna ad lagayein', 'asal ad jald lag jayega');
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
      if (raw.length > 1_000_000) req.destroy();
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
          return sendJson(res, 400, { error: first?.message || "Ghalat maloomat bheji gayi" });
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
    sendJson(res, 500, { error: "Website files nahi milein — zip dobara naye folder mein unzip karein" });
  }
});

if (!process.env.ADMIN_SETUP_CODE) {
  try {
    const admins = sqlite.prepare("SELECT id FROM users WHERE is_admin = 1 LIMIT 1").all();
    if (admins.length === 0) {
      const codeFile = join(ROOT_DIR, "data", "admin-setup-code.txt");
      let code = "";
      try { code = readFileSync(codeFile, "utf8").trim(); } catch {}
      if (!code) {
        code = "AH-" + randomBytes(4).toString("hex").toUpperCase();
        writeFileSync(codeFile, code + "\n");
      }
      process.env.ADMIN_SETUP_CODE = code;
      console.log("");
      console.log("==================================================");
      console.log("  ADMIN SETUP CODE: " + code);
      console.log("  Browser mein /ah-admin-panel khol kar account");
      console.log("  banayein, phir wahan ye code daalein, aap admin ban");
      console.log("  jayenge. Ye code data/admin-setup-code.txt");
      console.log("  mein bhi save hai. Kisi ko na batayein.");
      console.log("==================================================");
      console.log("");
    }
  } catch {}
}

server.on("error", (err: NodeJS.ErrnoException) => {
  if (err.code === "EADDRINUSE") {
    console.log("");
    console.log("ERROR: Port " + PORT + " pehle se istemal mein hai.");
    console.log("Lagta hai purana server abhi chal raha hai — purani");
    console.log("kaali window band karke phir start karein.");
    process.exit(1);
  }
  throw err;
});

server.listen(PORT, () => {
  console.log("==================================================");
  console.log("  AH WhatsApp Channel Dealing chal raha hai!");
  console.log("  Browser mein ye kholein: http://localhost:" + PORT);
  console.log("  Admin Panel (sirf owner): http://localhost:" + PORT + "/ah-admin-panel");
  console.log("  Band karne ke liye is window mein Ctrl+C dabayein.");
  console.log("==================================================");
  console.log(`Database: ${DB_PATH}`);

});
