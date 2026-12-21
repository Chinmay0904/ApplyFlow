import { AppError } from './AppError.js';
import { isValidTimezone } from './dateUtils.js';

/**
 * Build a calendar file (RFC 5545 iCalendar) with one follow-up event.
 *
 * - A follow-up date with a time becomes a one-hour event.
 *   When a timezone is supplied, the local date/time is converted to UTC and
 *   written with a trailing Z, so every calendar app shows the exact instant.
 *   Without a timezone, the old "floating" local time format is kept.
 * - A follow-up date without a time becomes an all-day event.
 */

/** Offset of a timezone at a given instant (local minus UTC, in milliseconds). */
function timezoneOffsetMs(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (type) => Number(parts.find((part) => part.type === type)?.value || 0);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'), get('second'));
  return asUtc - date.getTime();
}

/** Convert a wall-clock date and time in a timezone to the matching UTC instant. */
function zonedDateTimeToUtc(day, time, timeZone) {
  const [year, month, date] = day.split('-').map(Number);
  const [hours, minutes] = time.split(':').map(Number);
  const localAsUtc = Date.UTC(year, month - 1, date, hours, minutes, 0);
  let offset = timezoneOffsetMs(new Date(localAsUtc), timeZone);
  let utc = localAsUtc - offset;
  // Refine once for daylight-saving changes around the event date.
  offset = timezoneOffsetMs(new Date(utc), timeZone);
  utc = localAsUtc - offset;
  return new Date(utc);
}

function escapeIcsText(value = '') {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n');
}

/** Fold long lines at 75 octets (RFC 5545 section 3.1). */
function foldLine(line) {
  const parts = [];
  let current = '';
  let currentBytes = 0;
  let limit = 75;

  for (const char of line) {
    const size = Buffer.byteLength(char, 'utf8');
    if (currentBytes + size > limit) {
      parts.push(current);
      current = char;
      currentBytes = size;
      limit = 74; // continuation lines start with one space
    } else {
      current += char;
      currentBytes += size;
    }
  }
  parts.push(current);
  return parts.join('\r\n ');
}

function dateOnlyString(value) {
  return new Date(value).toISOString().slice(0, 10);
}

function compactDate(dateString) {
  return dateString.replace(/-/g, '');
}

function compactLocalDateTime(date) {
  const iso = date.toISOString();
  return `${compactDate(iso.slice(0, 10))}T${iso.slice(11, 19).replace(/:/g, '')}`;
}

function compactUtcDateTime(date) {
  return `${compactDate(date.toISOString().slice(0, 10))}T${date
    .toISOString()
    .slice(11, 19)
    .replace(/:/g, '')}Z`;
}

function nextDayCompact(dateString) {
  const next = new Date(`${dateString}T00:00:00.000Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return compactDate(next.toISOString().slice(0, 10));
}

function eventLabel(status) {
  if (status === 'Interview') return 'Interview';
  if (status === 'Assessment') return 'Assessment';
  return 'Follow-up';
}

export function buildFollowUpIcs(application, now = new Date(), timeZone = undefined) {
  if (!application?.followUpDate) {
    throw new AppError(400, 'Set a follow-up date before downloading a calendar file');
  }

  const day = dateOnlyString(application.followUpDate);
  const label = eventLabel(application.status);
  const summary = `${label}: ${application.companyName} (${application.jobRole})`;
  const location = [application.location, application.workMode].filter(Boolean).join(', ');

  const descriptionLines = [
    `Status: ${application.status}`,
    `Role: ${application.jobRole}`,
    application.jobType ? `Job type: ${application.jobType}` : '',
    location ? `Location: ${location}` : '',
    application.salary ? `Salary or stipend: ${application.salary}` : '',
    application.sourceUrl ? `Source: ${application.sourceUrl}` : '',
    application.notes ? `Notes:\n${application.notes}` : '',
    'Added with ApplyFlow.',
  ].filter(Boolean);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ApplyFlow//Application Tracker//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
  ];

  const time = application.followUpTime;
  let uidSuffix = compactDate(day);

  if (time) {
    const [hours, minutes] = time.split(':');
    const start = new Date(`${day}T${hours}:${minutes}:00.000Z`);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    uidSuffix += `T${hours}${minutes}`;
    if (timeZone && isValidTimezone(timeZone)) {
      const utcStart = zonedDateTimeToUtc(day, time, timeZone);
      const utcEnd = new Date(utcStart.getTime() + 60 * 60 * 1000);
      lines.push(`DTSTART:${compactUtcDateTime(utcStart)}`);
      lines.push(`DTEND:${compactUtcDateTime(utcEnd)}`);
    } else {
      lines.push(`DTSTART:${compactLocalDateTime(start)}`);
      lines.push(`DTEND:${compactLocalDateTime(end)}`);
    }
  } else {
    lines.push(`DTSTART;VALUE=DATE:${compactDate(day)}`);
    lines.push(`DTEND;VALUE=DATE:${nextDayCompact(day)}`);
  }

  lines.push(
    `UID:applyflow-${application._id}-${uidSuffix}@applyflow.app`,
    `DTSTAMP:${compactUtcDateTime(now)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(descriptionLines.join('\n'))}`
  );

  if (location) lines.push(`LOCATION:${escapeIcsText(location)}`);
  if (application.sourceUrl) lines.push(`URL:${escapeIcsText(application.sourceUrl)}`);
  lines.push('STATUS:CONFIRMED');

  if (time) {
    lines.push(
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsText(`${label} reminder`)}`,
      'TRIGGER:-PT30M',
      'END:VALARM'
    );
  }

  lines.push('END:VEVENT', 'END:VCALENDAR');

  return `${lines.map(foldLine).join('\r\n')}\r\n`;
}
