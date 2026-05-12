import path from "path";
import fs from "fs";

// sql.js is a pure-JS SQLite port — no native binaries required
let SQL: any = null;
let _db: any = null;

async function getSQL() {
  if (SQL) return SQL;
  // Dynamic require to avoid SSR issues
  const initSqlJs = require("sql.js");
  SQL = await initSqlJs();
  return SQL;
}

export async function getDb() {
  if (_db) return _db;
  const sqlJs = await getSQL();
  const dbPath = path.join(process.cwd(), "supplyrisk.db");
  const fileBuffer = fs.readFileSync(dbPath);
  _db = new sqlJs.Database(fileBuffer);
  return _db;
}

/** Run a SELECT and return rows as plain objects */
export function queryAll(db: any, sql: string, params: any[] = []): any[] {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows: any[] = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}
