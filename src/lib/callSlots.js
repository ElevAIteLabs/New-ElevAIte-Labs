/**
 * Call booking slots for the contact form.
 *
 * Availability is defined in India time (IST, UTC+5:30, no daylight saving),
 * because that is where the team is. Visitors see the same instants in their
 * own time zone. api/contact.php holds a copy of CALL_WINDOWS and refuses any
 * slot outside it, so keep the two in step when the hours change.
 */

export const CALL_WINDOWS = {
  // Mornings in the US and Canada, afternoons in the UK.
  global: { days: [1, 2, 3, 4, 5], start: '18:30', end: '23:30' },
  india: { days: [1, 2, 3, 4, 5, 6], start: '10:00', end: '19:00' },
};
export const SLOT_MINUTES = 30;
export const MIN_NOTICE_HOURS = 3;
export const HORIZON_DAYS = 28;

const IST_OFFSET_MS = 330 * 60 * 1000;
const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Every bookable slot start (ms since epoch, UTC) for a region, soonest first. */
export const slotStarts = (region, now = Date.now()) => {
  const win = CALL_WINDOWS[region] || CALL_WINDOWS.india;
  const first = toMinutes(win.start);
  const last = toMinutes(win.end) - SLOT_MINUTES;
  const earliest = now + MIN_NOTICE_HOURS * 3600 * 1000;
  const istToday = new Date(now + IST_OFFSET_MS);
  const out = [];
  for (let i = 0; i <= HORIZON_DAYS; i += 1) {
    // A UTC date object used only for its calendar fields, standing in for the IST date.
    const day = new Date(Date.UTC(istToday.getUTCFullYear(), istToday.getUTCMonth(), istToday.getUTCDate() + i));
    if (!win.days.includes(day.getUTCDay())) continue;
    for (let m = first; m <= last; m += SLOT_MINUTES) {
      const t = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), 0, m) - IST_OFFSET_MS;
      if (t >= earliest) out.push(t);
    }
  }
  return out;
};

export const detectTimeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
};

export const isIndiaZone = (tz) => /^Asia\/(Kolkata|Calcutta)$/.test(tz || '');

/** Zones offered in the time zone picker, plus whatever the browser reported. */
export const ZONE_CHOICES = [
  ['America/New_York', 'New York, Toronto (Eastern)'],
  ['America/Chicago', 'Chicago (Central)'],
  ['America/Denver', 'Denver (Mountain)'],
  ['America/Los_Angeles', 'Los Angeles, Vancouver (Pacific)'],
  ['America/Halifax', 'Halifax (Atlantic)'],
  ['Europe/London', 'London (UK)'],
  ['Europe/Dublin', 'Dublin (Ireland)'],
  ['Europe/Berlin', 'Berlin, Paris (Central Europe)'],
  ['Asia/Dubai', 'Dubai (Gulf)'],
  ['Asia/Kolkata', 'India (IST)'],
  ['Asia/Singapore', 'Singapore'],
  ['Australia/Sydney', 'Sydney (Australia)'],
];

/** "New York" from "America/New_York". */
export const zoneCity = (tz) => {
  const known = ZONE_CHOICES.find(([z]) => z === tz);
  if (known) return known[1];
  return (tz.split('/').pop() || tz).replace(/_/g, ' ');
};

const fmtCache = new Map();
const fmt = (tz, opts) => {
  const key = tz + JSON.stringify(opts);
  if (!fmtCache.has(key)) fmtCache.set(key, new Intl.DateTimeFormat('en-US', { timeZone: tz, ...opts }));
  return fmtCache.get(key);
};

/** Calendar date of an instant in a time zone, as "2026-12-15". */
export const dayKey = (t, tz) => {
  const p = Object.fromEntries(fmt(tz, { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(t).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
};

// Newer ICU puts a narrow no-break space before AM/PM; plain spaces keep the
// labels splittable and identical across browsers.
export const timeLabel = (t, tz) => fmt(tz, { hour: 'numeric', minute: '2-digit' }).format(t).replace(/[\u202f\u00a0]/g, ' ');

/** "EST", "GMT", or "GMT+5:30" where a zone has no common abbreviation. */
export const zoneAbbr = (t, tz) => {
  if (isIndiaZone(tz)) return 'IST';
  const part = fmt(tz, { timeZoneName: 'short' }).formatToParts(t).find((x) => x.type === 'timeZoneName');
  return part ? part.value : tz;
};

/** "Tue 15 Dec" */
export const shortDate = (t, tz) => {
  const p = Object.fromEntries(fmt(tz, { weekday: 'short', day: 'numeric', month: 'short' }).formatToParts(t).map((x) => [x.type, x.value]));
  return `${p.weekday} ${p.day} ${p.month}`;
};

/** "Tuesday, 15 December" */
export const longDate = (t, tz) => {
  const p = Object.fromEntries(fmt(tz, { weekday: 'long', day: 'numeric', month: 'long' }).formatToParts(t).map((x) => [x.type, x.value]));
  return `${p.weekday}, ${p.day} ${p.month}`;
};

/** "9:30 to 10:00 AM EST", or "11:30 AM to 12:00 PM IST" when the halves differ. */
export const rangeLabel = (t, tz) => {
  const a = timeLabel(t, tz);
  const b = timeLabel(t + SLOT_MINUTES * 60000, tz);
  const [aTime, aPart] = a.split(' ');
  const [, bPart] = b.split(' ');
  return `${aPart === bPart ? aTime : a} to ${b} ${zoneAbbr(t, tz)}`;
};

/**
 * The month grid for a "YYYY-MM" key, Monday first: an array of weeks, each
 * seven cells of { key, day } or null for padding.
 */
export const monthGrid = (ym) => {
  const [y, m] = ym.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7;
  const cells = Array(lead).fill(null);
  for (let d = 1; d <= days; d += 1) {
    cells.push({ key: `${ym}-${String(d).padStart(2, '0')}`, day: d });
  }
  while (cells.length % 7) cells.push(null);
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
};

export const monthTitle = (ym) => {
  const [y, m] = ym.split('-').map(Number);
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.UTC(y, m - 1, 1));
};

export const shiftMonth = (ym, delta) => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};
