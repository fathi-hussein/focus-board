/**
 * Formats a Date object as a local YYYY-MM-DD string without UTC shift.
 */
export function toLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Parses a YYYY-MM-DD string into a local Date at 00:00:00.
 */
export function parseLocalDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

/**
 * Adds (or subtracts) days from a YYYY-MM-DD string.
 */
export function addDays(dateStr: string, days: number): string {
  const date = parseLocalDate(dateStr);
  date.setDate(date.getDate() + days);
  return toLocalDateString(date);
}

/**
 * Returns the 7 YYYY-MM-DD dates (Monday -> Sunday) for the week containing `anchorDateStr`.
 */
export function getWeekDates(anchorDateStr: string = toLocalDateString()): string[] {
  const anchor = parseLocalDate(anchorDateStr);
  const dayOfWeek = anchor.getDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() + diffToMonday);

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return toLocalDateString(d);
  });
}

/**
 * Formats YYYY-MM-DD for readable UI display (e.g., "Dec 6, 2026").
 */
export function formatDisplayDate(dateStr: string): string {
  const date = parseLocalDate(dateStr);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Checks whether an incomplete task is strictly past due before today.
 */
export function isOverdue(dueDate: string | undefined, completed: boolean): boolean {
  if (!dueDate || completed) return false;
  return dueDate < toLocalDateString();
}