const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const pad = (n: number) => String(n).padStart(2, "0");

/** The phone's local date as YYYY-MM-DD (toISOString would give the UTC date). */
export const todayKey = (now = new Date()) =>
  `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

/** Inverse of todayKey: a YYYY-MM-DD key as a local Date. */
export const fromDateKey = (key: string) => {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
};

export function formatDate(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return `${pad(day)} ${MONTHS[month - 1]} ${year}`;
}

export function formatLongDate(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return `${DAYS[new Date(year, month - 1, day).getDay()]}, ${formatDate(key)}`;
}

/** One report per date, so the sequence is always 01. */
export const reportNumber = (key: string) =>
  `DOR-${key.slice(0, 4)}-${key.slice(5, 7)}${key.slice(8)}-01`;
