// Pure helpers (safe for client and server). The server runs in UTC, so the
// Israeli calendar day and clock time must always be computed explicitly.

const TZ = "Asia/Jerusalem";

// "YYYY-MM-DD" for the Israeli calendar day of the given instant.
export function israelDateString(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

// "HH:mm" in Israel time, 24-hour.
export function formatIsraelTime(d: Date | null | undefined): string {
  if (!d) return "";
  return new Intl.DateTimeFormat("he-IL", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(d);
}

// "21.12.2026" from a stored "YYYY-MM-DD" string.
export function formatDayString(date: string): string {
  const [y, m, d] = date.split("-");
  return `${d}.${m}.${y}`;
}

// Hebrew weekday name for a stored "YYYY-MM-DD" string ("יום ראשון").
export function weekdayHe(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("he-IL", { weekday: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, d))
  );
}

export const DATE_STRING_RE = /^\d{4}-\d{2}-\d{2}$/;
