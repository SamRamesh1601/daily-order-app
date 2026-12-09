// Each entry upgrades the database by one version (PRAGMA user_version).
import { SCHEMA_V1 } from '../schema';

export const MIGRATIONS: string[] = [
  // v1: initial schema
  SCHEMA_V1,
  // v2: rebuild `reports` without the UNIQUE(report_date) and status CHECK constraints
  `CREATE TABLE reports_new (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     report_date TEXT NOT NULL,
     report_number TEXT NOT NULL UNIQUE,
     status TEXT NOT NULL DEFAULT 'draft',
     submitted_at TEXT
   );
   INSERT INTO reports_new (id, report_date, report_number, status, submitted_at)
     SELECT id, report_date, report_number, status, submitted_at FROM reports;
   DROP TABLE reports;
   ALTER TABLE reports_new RENAME TO reports;`,
];