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

// Chrome on Windows still reports some older timezone names (for example Asia/Calcutta).
// Map them to the current names so the app shows the same name everywhere.
const TIMEZONE_ALIASES = {
  'Asia/Calcutta': 'Asia/Kolkata',
  'Asia/Katmandu': 'Asia/Kathmandu',
  'Asia/Rangoon': 'Asia/Yangon',
  'Asia/Saigon': 'Asia/Ho_Chi_Minh',
  'Europe/Kiev': 'Europe/Kyiv',
  'America/Buenos_Aires': 'America/Argentina/Buenos_Aires',
};

export function normalizeTimezone(zone) {
  return TIMEZONE_ALIASES[zone] || zone;
}

export function getBrowserTimezone() {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    return normalizeTimezone(zone);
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

  const set = new Set(zones.map((zone) => normalizeTimezone(zone)));
  // Some browsers list old aliases only (for example Asia/Calcutta),
  // so the common names are always available too.
  ['Asia/Kolkata', 'UTC', current, getBrowserTimezone()]
    .filter(Boolean)
    .forEach((zone) => set.add(zone));
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}
