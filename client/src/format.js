export const CATEGORY_LABEL = {
  water: 'Water supply',
  electricity: 'Electricity',
  sanitation: 'Garbage and drains',
  road: 'Roads',
  streetlight: 'Streetlights',
  other: 'Other',
};

export const STATUS_LABEL = { open: 'Open', in_progress: 'In progress', resolved: 'Resolved' };
export const LEVEL_LABEL = ['Ward officer', 'Department head', 'Admin'];
export const WARDS = Array.from({ length: 12 }, (_, i) => i + 1);

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

export function timeAgo(date) {
  const s = (new Date(date) - Date.now()) / 1000;
  const a = Math.abs(s);
  if (a < 3600) return rtf.format(Math.round(s / 60), 'minute');
  if (a < 86400) return rtf.format(Math.round(s / 3600), 'hour');
  return rtf.format(Math.round(s / 86400), 'day');
}

export function dueText(date, status) {
  if (status === 'resolved') return null;
  const ms = new Date(date) - Date.now();
  const hrs = Math.abs(ms) / 36e5;
  const span = hrs >= 48 ? `${Math.round(hrs / 24)} days` : `${Math.max(1, Math.round(hrs))} hrs`;
  return ms < 0 ? { late: true, text: `${span} past deadline` } : { late: false, text: `${span} left` };
}

export const fullDate = (d) =>
  new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
