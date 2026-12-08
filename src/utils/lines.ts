import type { LineInput } from "../db/reports";

export function parsePrice(text: string) {
  const value = text.trim();
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(value)) return null;
  const minor = Math.round(Number(value) * 100);
  return minor > 0 ? minor : null;
}

export function parseQuantity(text: string) {
  const value = text.trim();
  if (!/^\d{1,6}$/.test(value)) return null;
  return Number(value) > 0 ? Number(value) : null;
}

export const totals = (items: LineInput[]) => ({
  types: new Set(items.map((i) => i.name.toLowerCase())).size,
  quantity: items.reduce((sum, i) => sum + i.quantity, 0),
  totalMinor: items.reduce((sum, i) => sum + i.priceMinor * i.quantity, 0),
});
