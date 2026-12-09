import type { SQLiteDatabase } from "expo-sqlite";
import { reportNumber } from "../utils/date";

export type ReportStatus = "draft" | "generated" | "submitted";

export type ReportSummary = {
  id: number;
  date: string;
  number: string;
  status: ReportStatus;
  productCount: number;
  totalQuantity: number;
  totalMinor: number;
};

export function listReports(db: SQLiteDatabase) {
  return db.getAllAsync<ReportSummary>(
    `SELECT r.id, r.report_date AS date, r.report_number AS number, r.status,
       COUNT(DISTINCT LOWER(i.name)) AS productCount,
       COALESCE(SUM(i.quantity), 0) AS totalQuantity,
       COALESCE(SUM(i.price_minor * i.quantity), 0) AS totalMinor
     FROM reports r LEFT JOIN report_items i ON i.report_id = r.id
     GROUP BY r.id ORDER BY r.report_date DESC`,
  );
}

export async function deleteReportINDB(
  db: SQLiteDatabase,
  reportId: number,
) {
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `DELETE FROM report_items WHERE report_id = ?`,
      [reportId],
    );

    await db.runAsync(
      `DELETE FROM reports WHERE id = ?`,
      [reportId],
    );
  });
}

export type Report = {
  id: number;
  date: string;
  number: string;
  status: ReportStatus;
};
export type LineInput = { name: string; priceMinor: number; quantity: number };
export type ReportItem = LineInput & { id: number };

const REPORT_COLUMNS =
  "id, report_date AS date, report_number AS number, status";

export const getReport = (db: SQLiteDatabase, id: number) =>
  db.getFirstAsync<Report>(
    `SELECT ${REPORT_COLUMNS} FROM reports WHERE id = ?`,
    [id],
  );

export const getReportByDate = (db: SQLiteDatabase, date: string) =>
  db.getFirstAsync<Report>(
    `SELECT ${REPORT_COLUMNS} FROM reports WHERE report_date = ?`,
    [date],
  );

export const listItems = (db: SQLiteDatabase, reportId: number) =>
  db.getAllAsync<ReportItem>(
    "SELECT id, name, price_minor AS priceMinor, quantity FROM report_items WHERE report_id = ? ORDER BY id",
    [reportId],
  );

/**
 * Replaces all lines of a report with `lines`. The report for `date` is created
 * on the first save. Any save puts the report back to "draft", because an
 * earlier PDF no longer matches. Returns the report id, or null when there is
 * nothing to save yet.
 */
export async function saveLines(
  db: SQLiteDatabase,
  reportId: number | null,
  date: string,
  lines: LineInput[],
) {
  if (reportId === null && lines.length === 0) return null;
  let id = reportId;
  await db.withTransactionAsync(async () => {
    if (id === null) {
      await db.runAsync(
        "INSERT OR IGNORE INTO reports (report_date, report_number) VALUES (?, ?)",
        [date, reportNumber(date)],
      );
      id = (await getReportByDate(db, date))!.id;
    }
    await db.runAsync("DELETE FROM report_items WHERE report_id = ?", [id]);
    for (const line of lines) {
      await db.runAsync(
        "INSERT INTO report_items (report_id, name, price_minor, quantity) VALUES (?, ?, ?, ?)",
        [id, line.name, line.priceMinor, line.quantity],
      );
    }
    await db.runAsync(
      "UPDATE reports SET status = 'draft', submitted_at = NULL WHERE id = ?",
      [id],
    );
  });
  return id;
}

/** Records that the PDF was shared. A submitted bill keeps its status. */
export const markGenerated = (db: SQLiteDatabase, reportId: number) =>
  db.runAsync(
    "UPDATE reports SET status = 'generated' WHERE id = ? AND status = 'draft'",
    [reportId],
  );

export const markSubmitted = (db: SQLiteDatabase, reportId: number) =>
  db.runAsync(
    "UPDATE reports SET status = 'submitted', submitted_at = ? WHERE id = ?",
    [new Date().toISOString(), reportId],
  );
