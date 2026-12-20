export const JOB_TYPES = ['Internship', 'Full-Time', 'Part-Time'];

export const WORK_MODES = ['Remote', 'Hybrid', 'On-site'];

export const APPLICATION_STATUSES = [
  'Wishlist',
  'Applied',
  'Assessment',
  'Interview',
  'Offer',
  'Rejected',
  'Withdrawn',
];

// Statuses that close an application. They are not tracked for follow-ups.
export const TERMINAL_STATUSES = ['Rejected', 'Withdrawn'];

export const STATUS_COLORS = {
  Wishlist: '#94a3b8',
  Applied: '#2563eb',
  Assessment: '#d97706',
  Interview: '#7c3aed',
  Offer: '#059669',
  Rejected: '#dc2626',
  Withdrawn: '#64748b',
};

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'followUp', label: 'Upcoming follow-up' },
];

export const PAGE_SIZE = 8;
