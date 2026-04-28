import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import fs from "node:fs";
import { logger } from "./logger";

const dataDir = path.resolve(process.cwd(), ".data");
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, "codelens.sqlite");
export const sqlite: DatabaseSync = new DatabaseSync(dbPath);
sqlite.exec("PRAGMA journal_mode = WAL;");
sqlite.exec("PRAGMA foreign_keys = ON;");

sqlite.exec(`
  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    language TEXT NOT NULL,
    code_snippet TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    overall_score INTEGER,
    summary TEXT,
    issues TEXT,
    metrics TEXT,
    error_message TEXT,
    created_date TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);
sqlite.exec(
  `CREATE INDEX IF NOT EXISTS idx_reviews_created_date ON reviews(created_date DESC);`,
);

logger.info({ dbPath }, "SQLite database ready");

export interface ReviewRow {
  id: number;
  title: string;
  language: string;
  code_snippet: string;
  status: string;
  overall_score: number | null;
  summary: string | null;
  issues: string | null;
  metrics: string | null;
  error_message: string | null;
  created_date: string;
}

export interface Issue {
  severity: "critical" | "warning" | "info" | "suggestion";
  category:
    | "bug"
    | "security"
    | "performance"
    | "style"
    | "best_practice"
    | "readability"
    | "error_handling";
  title: string;
  description: string;
  line_number: number;
  suggestion: string;
}

export interface Metrics {
  readability: number;
  security: number;
  performance: number;
  maintainability: number;
  best_practices: number;
}

export function rowToReview(row: ReviewRow) {
  return {
    id: row.id,
    title: row.title,
    language: row.language,
    code_snippet: row.code_snippet,
    status: row.status,
    overall_score: row.overall_score,
    summary: row.summary,
    issues: row.issues ? (JSON.parse(row.issues) as Issue[]) : null,
    metrics: row.metrics ? (JSON.parse(row.metrics) as Metrics) : null,
    error_message: row.error_message,
    created_date: new Date(
      row.created_date.replace(" ", "T") + "Z",
    ).toISOString(),
  };
}
