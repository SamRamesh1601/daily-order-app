import type { CurrencyCode } from "./currency";

/** Formats an amount stored in paise/cents. */
export function formatMoney(minor: number, currency: CurrencyCode) {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
  }).format(minor / 100);
}
