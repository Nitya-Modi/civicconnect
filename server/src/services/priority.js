import { CATEGORY_CONFIG } from '../utils/constants.js';

const DAY = 24 * 60 * 60 * 1000;

export function scoreComplaint(c, now = new Date()) {
  const { urgency } = CATEGORY_CONFIG[c.category];
  const daysPending = Math.max(0, (now - c.createdAt) / DAY);
  const extraReports = Math.min(Math.max(c.reporters.length - 1, 0), 10);
  return Math.round(urgency * 10 + extraReports * 6 + daysPending * 4 + c.level * 15);
}

export function dueDateFor(category, from = new Date(), factor = 1) {
  const hours = CATEGORY_CONFIG[category].slaHours * factor;
  return new Date(from.getTime() + hours * 60 * 60 * 1000);
}
