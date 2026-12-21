/**
 * Date helpers.
 *
 * Date-only fields (applicationDate, followUpDate) are stored as UTC midnight.
 * "Today" is resolved in the user's timezone (tz) when one is supplied, and
 * falls back to UTC so results stay stable everywhere.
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

export function isValidTimezone(value) {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** Calendar date (YYYY-MM-DD) of "now" in the given IANA timezone. */
export function todayDateOnlyInTimezone(timeZone = 'UTC') {
  const tz = isValidTimezone(timeZone) ? timeZone : 'UTC';
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const get = (type) => parts.find((part) => part.type === type)?.value || '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function startOfTodayInTimezone(timeZone = 'UTC') {
  return parseDateOnly(todayDateOnlyInTimezone(timeZone));
}

export function startOfTodayUTC() {
  const now = new Date();
  return new Date(`${now.toISOString().slice(0, 10)}T00:00:00.000Z`);
}

export function addDaysUTC(date, days) {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}
