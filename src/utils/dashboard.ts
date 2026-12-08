import type { ReportSummary } from "../db/reports";

export const RECENT_LIMIT = 14;

export function summarizeDashboard(reports: ReportSummary[], today: string) {
  const month = reports.filter((r) => r.date.startsWith(today.slice(0, 7)));
  return {
    todayReport: reports.find((r) => r.date === today) ?? null,
    previous: reports.filter((r) => r.date !== today),
    monthCount: month.length,
    monthSubmitted: month.filter((r) => r.status === "submitted").length,
  };
}
