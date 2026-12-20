/**
 * Date helpers.
 *
 * Date-only fields (applicationDate, followUpDate) are stored as UTC midnight.
 * All "today" comparisons use the UTC calendar day, so overdue/today/upcoming
 * checks give the same result on every server and client timezone.
 */

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function parseDateOnly(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!DATE_ONLY_PATTERN.test(text)) return null;
  const date = new Date(`${text}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return null;
  // Reject roll-over dates such as 2024-02-31.
  if (date.toISOString().slice(0, 10) !== text) return null;
  return date;
}

export function isValidDateOnly(value) {
  return parseDateOnly(value) !== null;
}

export function startOfTodayUTC() {
  const now = new Date();
  return new Date(`${now.toISOString().slice(0, 10)}T00:00:00.000Z`);
}

export function addDaysUTC(date, days) {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}
