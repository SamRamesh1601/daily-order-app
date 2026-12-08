import type { SQLiteDatabase } from 'expo-sqlite';

export type ReportStatus = 'draft' | 'generated' | 'submitted';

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
       COUNT(i.id) AS productCount,
       COALESCE(SUM(i.quantity), 0) AS totalQuantity,
       COALESCE(SUM(i.price_minor * i.quantity), 0) AS totalMinor
     FROM reports r LEFT JOIN report_items i ON i.report_id = r.id
     GROUP BY r.id ORDER BY r.report_date DESC`,
  );
}
