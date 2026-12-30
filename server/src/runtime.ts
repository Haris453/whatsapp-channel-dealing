// Minimal local runtime for the action definitions in actions.ts:
// defineAction just records the request/response schemas and handler;
// index.ts validates requests with zod and dispatches by action name.

import { z } from "zod";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

export { z };

export interface Ctx {
  db<T = typeof schema>(): BetterSQLite3Database<typeof schema>;
  invalidateQueries(): void;
}

export interface ActionDef<Req extends z.ZodTypeAny, Res extends z.ZodTypeAny> {
  description?: string;
  request: Req;
  response: Res;
  handler: (ctx: Ctx, args: z.infer<Req>) => Promise<z.infer<Res>>;
}

export function defineAction<Req extends z.ZodTypeAny, Res extends z.ZodTypeAny>(
  def: ActionDef<Req, Res>,
): ActionDef<Req, Res> {
  return def;
}

export type ActionsModule = Record<string, ActionDef<z.ZodTypeAny, z.ZodTypeAny>>;
