// Must match the enum values in server/src/db/schema.sql
export const STATUSES = ['Wishlist', 'Applied', 'Interview', 'Offer', 'Rejected'];
export const PRIORITIES = ['Low', 'Medium', 'High'];
export const WORK_MODES = ['On-site', 'Hybrid', 'Remote'];

/** Colours per status, used by badges, board columns and the chart. */
export const STATUS_STYLES = {
  Wishlist: { badge: 'bg-slate-100 text-slate-700 ring-slate-200', dot: 'bg-slate-400', chart: '#94a3b8' },
  Applied: { badge: 'bg-sky-50 text-sky-800 ring-sky-200', dot: 'bg-sky-500', chart: '#0ea5e9' },
  Interview: { badge: 'bg-amber-50 text-amber-800 ring-amber-200', dot: 'bg-amber-500', chart: '#f59e0b' },
  Offer: { badge: 'bg-emerald-50 text-emerald-800 ring-emerald-200', dot: 'bg-emerald-500', chart: '#10b981' },
  Rejected: { badge: 'bg-rose-50 text-rose-800 ring-rose-200', dot: 'bg-rose-500', chart: '#f43f5e' },
};

export const STATUS_DESCRIPTIONS = {
  Wishlist: 'Jobs you plan to apply to',
  Applied: 'Waiting to hear back',
  Interview: 'In the interview process',
  Offer: 'You got an offer',
  Rejected: 'Closed — learn and move on',
};

export const PRIORITY_STYLES = {
  Low: 'text-slate-500',
  Medium: 'text-sky-700',
  High: 'text-rose-700',
};
