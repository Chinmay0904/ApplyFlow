import { AppError } from './AppError.js';

/**
 * Build a calendar file (RFC 5545 iCalendar) with one follow-up event.
 *
 * - A follow-up date with a time becomes a one-hour event.
 *   The time is stored as a "floating" local time (no timezone suffix), so the
 *   calendar app places it at that clock time in the user's own timezone.
 * - A follow-up date without a time becomes an all-day event.
 */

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

export function buildFollowUpIcs(application, now = new Date()) {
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
    lines.push(`DTSTART:${compactLocalDateTime(start)}`);
    lines.push(`DTEND:${compactLocalDateTime(end)}`);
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
