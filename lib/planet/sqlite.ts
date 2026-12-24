import { readFileSync } from "node:fs";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import type { Database } from "./planet.ts";

/** Node에 들어 있는 SQLite. 내 컴퓨터와 테스트에서만 쓴다. */
export function openSqlite(path: string): Database {
  const db = new DatabaseSync(path);
  if (!db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'cats'").get()) {
    db.exec(readFileSync("cloudflare/migrations/0001_cats.sql", "utf8"));
  }
  return { query: async (sql, values = []) => ({ rows: db.prepare(sql).all(...(values as SQLInputValue[])) }) };
}
