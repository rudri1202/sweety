// Dates are handled as 'YYYY-MM-DD' strings, which compare correctly with < and >.

export function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  if (value < '1900-01-01') return false;
  const date = new Date(`${value}T00:00:00Z`);
  // The round trip rejects days that do not exist, such as 2026-02-30.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function isValidTimezone(timezone) {
  if (!timezone) return false;
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

export function todayIn(timezone, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type) => parts.find((part) => part.type === type).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

const REPORT_RANGES = {
  daily: (date) => ({ from: date, to: date }),

  'month-to-date': (date) => ({ from: `${date.slice(0, 7)}-01`, to: date }),

  // The whole month before the selected date.
  monthly: (date) => {
    const [year, month] = date.split('-').map(Number);
    const firstDay = new Date(Date.UTC(year, month - 2, 1));
    const lastDay = new Date(Date.UTC(year, month - 1, 0));
    return { from: firstDay.toISOString().slice(0, 10), to: lastDay.toISOString().slice(0, 10) };
  },
};

export const isReportType = (type) => Object.hasOwn(REPORT_RANGES, type);
export const getReportRange = (type, date) => REPORT_RANGES[type](date);
