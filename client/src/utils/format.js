// Date helpers. Kept as plain functions so they are easy to unit test.

const dateFmt = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

/** 'YYYY-MM-DD' -> Date at local midnight (avoids the UTC off-by-one-day bug). */
export function parseDateOnly(value) {
  if (!value) return null;
  const [y, m, d] = value.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatDate(value) {
  const d = parseDateOnly(value);
  return d ? dateFmt.format(d) : '—';
}

export function formatDateTime(value) {
  return value ? dateTimeFmt.format(new Date(value)) : '—';
}

/** Whole days between today and a date-only string (negative = in the past). */
export function daysUntil(value, today = new Date()) {
  const d = parseDateOnly(value);
  if (!d) return null;
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((d - start) / 86400000);
}

/** "today", "tomorrow", "in 3 days", "2 days ago" */
export function relativeDay(value, today = new Date()) {
  const n = daysUntil(value, today);
  if (n === null) return '';
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n === -1) return 'yesterday';
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
}

/** ISO timestamp -> value for <input type="datetime-local"> (local time, no seconds). */
export function toDateTimeLocal(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Today's date as 'YYYY-MM-DD' in local time. */
export function todayString(today = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
}
