/**
 * Date helpers.
 * Dates are stored as UTC midnight, so all comparisons use the UTC calendar day.
 * This keeps "overdue", "today" and "upcoming" stable in every timezone.
 */

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function todayUTC() {
  return new Date().toISOString().slice(0, 10);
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

export function formatShortDate(dateString) {
  if (!isValidDateOnly(dateString)) return dateString;
  return new Date(`${dateString}T00:00:00.000Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/** Returns 'overdue' | 'today' | 'upcoming' | null for a follow-up date. */
export function getFollowUpState(value) {
  if (!value) return null;
  const dateString = toDateInputValue(value);
  if (!dateString) return null;
  const today = todayUTC();
  if (dateString < today) return 'overdue';
  if (dateString === today) return 'today';
  return 'upcoming';
}

export function describeFollowUpState(value) {
  const state = getFollowUpState(value);
  if (state === 'overdue') return 'Overdue';
  if (state === 'today') return 'Due today';
  if (state === 'upcoming') return 'Upcoming';
  return '';
}
