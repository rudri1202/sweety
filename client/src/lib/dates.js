// Dates are 'YYYY-MM-DD' strings, the same as in the API.

const pad = (number) => String(number).padStart(2, '0');

/** Today where the user is. */
export function getToday(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function addDays(date, days) {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

/** Every date from `from` up to and including `to`. */
export function listDays(from, to) {
  const days = [];
  for (let day = from; day <= to; day = addDays(day, 1)) days.push(day);
  return days;
}

const format = (options) => {
  const formatter = new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' });
  return (date) => formatter.format(new Date(`${date}T00:00:00Z`));
};

export const formatDate = format({ day: 'numeric', month: 'short', year: 'numeric' });
export const formatDay = format({ weekday: 'long', day: 'numeric', month: 'long' });

export const formatRange = (from, to) =>
  from === to ? formatDate(from) : `${formatDate(from)} – ${formatDate(to)}`;
