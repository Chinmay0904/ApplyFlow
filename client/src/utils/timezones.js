const FALLBACK_TIMEZONES = [
  'Asia/Kolkata',
  'Asia/Dubai',
  'Asia/Singapore',
  'Europe/London',
  'Europe/Berlin',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Australia/Sydney',
  'UTC',
];

export function getBrowserTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/** All IANA timezones plus the saved value and the browser timezone. */
export function getTimezoneOptions(current = '') {
  let zones = [];
  try {
    if (typeof Intl.supportedValuesOf === 'function') {
      zones = Intl.supportedValuesOf('timeZone');
    }
  } catch {
    zones = [];
  }
  if (zones.length === 0) zones = FALLBACK_TIMEZONES;

  const set = new Set(zones);
  // Some browsers list old aliases only (for example Asia/Calcutta),
  // so the common names are always available too.
  ['Asia/Kolkata', 'UTC', current, getBrowserTimezone()]
    .filter(Boolean)
    .forEach((zone) => set.add(zone));
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}
