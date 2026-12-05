export const CATEGORIES = ['water', 'electricity', 'sanitation', 'road', 'streetlight', 'other'];

export const CATEGORY_CONFIG = {
  water:       { urgency: 8, slaHours: 48 },
  electricity: { urgency: 7, slaHours: 24 },
  sanitation:  { urgency: 6, slaHours: 72 },
  road:        { urgency: 5, slaHours: 120 },
  streetlight: { urgency: 4, slaHours: 96 },
  other:       { urgency: 3, slaHours: 120 },
};

export const STATUSES = ['open', 'in_progress', 'resolved'];
export const ACTIVE = ['open', 'in_progress'];
export const WARD_COUNT = 12;
export const MAX_LEVEL = 2;
