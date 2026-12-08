import type { SQLiteDatabase } from "expo-sqlite";
import { reportNumber, todayKey } from "../utils/date";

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
// Submitted reports are locked: every write below carries this condition.
const UNLOCKED = `report_id IN (SELECT id FROM reports WHERE status != 'submitted')`;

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

// A change after the PDF was made means the PDF is out of date.
const backToDraft = (db: SQLiteDatabase, reportId: number) =>
  db.runAsync(
    `UPDATE reports SET status = 'draft' WHERE id = ? AND status = 'generated'`,
    [reportId],
  );

/** Adds a line. With no reportId, the report for `date` (today by default) is created first. Returns the report id. */
export async function addItem(
  db: SQLiteDatabase,
  reportId: number | null,
  line: LineInput,
  date = todayKey(),
) {
  let id = reportId;
  await db.withTransactionAsync(async () => {
    if (id === null) {
      await db.runAsync(
        "INSERT OR IGNORE INTO reports (report_date, report_number) VALUES (?, ?)",
        [date, reportNumber(date)],
      );
      id = (await getReportByDate(db, date))!.id;
    }
    const result = await db.runAsync(
      `INSERT INTO report_items (report_id, name, price_minor, quantity)
       SELECT id, ?, ?, ? FROM reports WHERE id = ? AND status != 'submitted'`,
      [line.name, line.priceMinor, line.quantity, id],
    );
    if (result.changes === 0) throw new Error("Report is locked");
    await backToDraft(db, id);
  });
  return id!;
}

export async function updateItem(
  db: SQLiteDatabase,
  reportId: number,
  itemId: number,
  line: LineInput,
) {
  const result = await db.runAsync(
    `UPDATE report_items SET name = ?, price_minor = ?, quantity = ? WHERE id = ? AND ${UNLOCKED}`,
    [line.name, line.priceMinor, line.quantity, itemId],
  );
  if (result.changes > 0) await backToDraft(db, reportId);
}

export async function changeQuantity(
  db: SQLiteDatabase,
  reportId: number,
  itemId: number,
  delta: number,
) {
  const result = await db.runAsync(
    `UPDATE report_items SET quantity = quantity + ? WHERE id = ? AND quantity + ? > 0 AND ${UNLOCKED}`,
    [delta, itemId, delta],
  );
  if (result.changes > 0) await backToDraft(db, reportId);
}

export async function deleteItem(
  db: SQLiteDatabase,
  reportId: number,
  itemId: number,
) {
  const result = await db.runAsync(
    `DELETE FROM report_items WHERE id = ? AND ${UNLOCKED}`,
    [itemId],
  );
  if (result.changes > 0) await backToDraft(db, reportId);
}

/** Marks the PDF as made. Does nothing for a submitted (locked) report. */
export async function markGenerated(db: SQLiteDatabase, reportId: number) {
  await db.runAsync(
    `UPDATE reports SET status = 'generated' WHERE id = ? AND status IN ('draft', 'generated')`,
    [reportId],
  );
}

/** Locks a report whose PDF was generated. Returns false if it was not in the generated state. */
export async function markSubmitted(db: SQLiteDatabase, reportId: number) {
  const result = await db.runAsync(
    `UPDATE reports SET status = 'submitted', submitted_at = ? WHERE id = ? AND status = 'generated'`,
    [new Date().toISOString(), reportId],
  );
  return result.changes > 0;
}
