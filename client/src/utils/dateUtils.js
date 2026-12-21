/**
 * Date helpers.
 * Date-only fields are stored as UTC midnight, so the calendar date is read in UTC.
 * "Today" can be resolved in the user's timezone (follow-ups) and falls back to UTC.
 */

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

/** Calendar date (YYYY-MM-DD) of "now" in an IANA timezone. */
export function todayInTimezone(timeZone) {
  if (!timeZone) return todayUTC();
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const get = (type) => parts.find((part) => part.type === type)?.value || '';
    return `${get('year')}-${get('month')}-${get('day')}`;
  } catch {
    return todayUTC();
  }
}

export function addDaysToDateString(dateString, days) {
  const date = new Date(`${dateString}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Friendly timezone label, for example "Asia/Kolkata (IST)" or "UTC". */
export function describeTimezone(timeZone) {
  const tz = timeZone || 'UTC';
  try {
    const short = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'short' })
      .formatToParts(new Date())
      .find((part) => part.type === 'timeZoneName')?.value;
    return short && short !== tz ? `${tz} (${short})` : tz;
  } catch {
    return 'UTC';
  }
}

export function isValidDateOnly(value) {
  if (typeof value !== 'string' || !DATE_ONLY_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return false;
  return date.toISOString().slice(0, 10) === value;
}

/** Convert a server date (ISO string or null) to a YYYY-MM-DD input value. */
export function toDateInputValue(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

/** Format a date as "Dec 20, 2026" in UTC, or return a fallback for empty values. */
export function formatDate(value, fallback = '\u2014') {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** Format a 24-hour HH:mm time (for example "14:30") as "2:30 PM". */
export function formatTime(value, fallback = '') {
  if (!value) return fallback;
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(value));
  if (!match) return fallback;
  const date = new Date(Date.UTC(2000, 0, 1, Number(match[1]), Number(match[2])));
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  });
}

/** "Dec 25, 2026 at 2:30 PM" (or just the date when no time is set). */
export function formatFollowUp(dateValue, timeValue) {
  const date = formatDate(dateValue);
  const time = formatTime(timeValue);
  return time ? `${date} at ${time}` : date;
}

export function formatShortDate(dateString) {
  if (!isValidDateOnly(dateString)) return dateString;
  return new Date(`${dateString}T00:00:00.000Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/** Returns 'overdue' | 'today' | 'upcoming' | null for a follow-up date. */
export function getFollowUpState(value, timeZone) {
  if (!value) return null;
  const dateString = toDateInputValue(value);
  if (!dateString) return null;
  const today = todayInTimezone(timeZone);
  if (dateString < today) return 'overdue';
  if (dateString === today) return 'today';
  return 'upcoming';
}

export function describeFollowUpState(value, timeZone) {
  const state = getFollowUpState(value, timeZone);
  if (state === 'overdue') return 'Overdue';
  if (state === 'today') return 'Due today';
  if (state === 'upcoming') return 'Upcoming';
  return '';
}
