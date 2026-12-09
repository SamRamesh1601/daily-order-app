import { Inter_400Regular, Inter_700Bold } from "@expo-google-fonts/inter";
import { Asset } from "expo-asset";
import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import type { Organization } from "../db/organization";
import type { Report, ReportItem } from "../db/reports";
import { formatDate } from "../utils/date";
import { totals } from "../utils/lines";
import { formatMoney } from "../utils/money";
import { localFileIntoDataURI } from "../utils/print";

// A4 portrait at 72 PPI.
const PAGE = { width: 595, height: 842 };

const escapeHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

async function logoDataUri(fileName: string | null) {
  if (!fileName) return null;
  try {
    const base64 = await new File(Paths.document, fileName).base64();
    const mime = fileName.toLowerCase().endsWith(".png")
      ? "image/png"
      : "image/jpeg";
    return `data:${mime};base64,${base64}`;
  } catch {
    return null; // a missing logo must not block the report
  }
}

/** Embeds Inter in the PDF so the phone's own font is never used. */
async function fontFace(source: number, weight: "normal" | "bold") {
  try {
    const asset = await Asset.fromModule(source).downloadAsync();
    const base64 = await new File(asset.localUri!).base64();
    return `@font-face { font-family: "Inter"; font-weight: ${weight}; src: url(data:font/ttf;base64,${base64}) format("truetype"); }`;
  } catch {
    return ""; // a font problem must not block the report
  }
}

export async function buildReportHtml(
  organization: Organization,
  report: Report,
  items: ReportItem[],
) {
  const money = (minor: number) =>
    escapeHtml(formatMoney(minor, organization.currency));
  const summary = totals(items);
  // const logo = await logoDataUri(organization.logoFile);
  // Not guarded before: if the logo could not be read in the release build,
  // the whole PDF (print and download) failed. A missing logo must not block it.
  let logo: string | null = null;
  try {
    logo = (await localFileIntoDataURI()) ?? null;
  } catch {
    logo = null;
  }
  const faces = [
    await fontFace(Inter_400Regular, "normal"),
    await fontFace(Inter_700Bold, "bold"),
  ].join("\n");

  const rows = items
    .map(
      (item) => `<tr>
        <td>${escapeHtml(item.name)}</td>
        <td class="num">${money(item.priceMinor)}</td>
        <td class="num">${item.quantity}</td>
        <td class="num strong">${money(item.priceMinor * item.quantity)}</td>
      </tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  ${faces}
  @page { margin: 36px; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "Inter", sans-serif; font-size: 14px; color: #171717; }
  .head { display: flex; align-items: center; gap: 12px; padding-bottom: 12px; border-bottom: 1px solid #D1D5DB; }
  .logo { width: 56px; height: 56px; object-fit: contain; }
  .org { font-size: 18px; font-weight: bold; }
  .muted { color: #525252; font-size: 13px; margin-top: 2px; }
  h1 { text-align: center; font-size: 20px; letter-spacing: 1px; margin: 20px 0 14px; }
  .meta { display: flex; justify-content: space-between; background: #F3F4F6; border: 1px solid #E5E7EB; padding: 8px 10px; margin-bottom: 14px; }
  .label { color: #525252; font-size: 12px; }
  .value { font-weight: bold; margin-top: 2px; }
  table { width: 100%; border-collapse: collapse; }
  thead { display: table-header-group; }
  tr { page-break-inside: avoid; }
  th { background: #F3F4F6; text-align: left; }
  th, td { border: 1px solid #D1D5DB; padding: 7px 8px; }
  .num { text-align: right; white-space: nowrap; }
  .strong { font-weight: bold; }
  .total { margin-top: 14px; padding-top: 10px; border-top: 2px solid #171717; display: flex; justify-content: space-between; align-items: center; page-break-inside: avoid; }
  .total .amount { font-size: 26px; font-weight: bold; }
  .foot { margin-top: 36px; padding-top: 10px; border-top: 1px solid #E5E7EB; text-align: center; color: #525252; font-size: 13px; page-break-inside: avoid; }
</style></head><body>
  <div class="head">
    ${logo ? `<img class="logo" src="${logo}" />` : ""}
    <div>
      <div class="org">${escapeHtml(organization.name)}</div>
      ${organization.address ? `<div class="muted">${escapeHtml(organization.address)}</div>` : ""}
      <div class="muted">Tel: ${escapeHtml(organization.contact)}</div>
    </div>
  </div>
  <h1>DAILY ORDER REPORT</h1>
  <div class="meta">
    <div><div class="label">REPORT NUMBER</div><div class="value">${escapeHtml(report.number)}</div></div>
    <div style="text-align:right"><div class="label">REPORTING DATE</div><div class="value">${formatDate(report.date)}</div></div>
  </div>
  <table>
    <thead><tr><th>Product</th><th class="num">Price</th><th class="num">Qty</th><th class="num">Total</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="total">
    <div><div class="label">${summary.types} product types • ${summary.quantity} total units</div><div class="value" style="font-size:16px">GRAND TOTAL</div></div>
    <div class="amount">${money(summary.totalMinor)}</div>
  </div>
</body></html>`;
}

/** Makes the real PDF and gives it the report number as its file name, so the share sheet shows a clear name. */
async function createPdfFile(
  organization: Organization,
  report: Report,
  items: ReportItem[],
) {
  const html = await buildReportHtml(organization, report, items);
  const { uri } = await Print.printToFileAsync({ html, ...PAGE });
  const target = new File(Paths.cache, `${report.number}.pdf`);
  if (target.exists) target.delete();
  await new File(uri).copy(target);
  return target.uri;
}

export async function sharePdf(
  organization: Organization,
  report: Report,
  items: ReportItem[],
) {
  if (!(await Sharing.isAvailableAsync()))
    throw new Error("Sharing is not available on this device");
  const uri = await createPdfFile(organization, report, items);
  await Sharing.shareAsync(uri, {
    mimeType: "application/pdf",
    dialogTitle: `Share ${report.number}`,
    UTI: "com.adobe.pdf",
  });
}

export async function printPdf(
  organization: Organization,
  report: Report,
  items: ReportItem[],
) {
  const html = await buildReportHtml(organization, report, items);
  await Print.printAsync({ html, ...PAGE });
}