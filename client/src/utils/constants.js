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
  Wishlist: '#a855f7',
  Applied: '#3b82f6',
  Assessment: '#f59e0b',
  Interview: '#d946ef',
  Offer: '#10b981',
  Rejected: '#f43f5e',
  Withdrawn: '#64748b',
};

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'followUp', label: 'Upcoming follow-up' },
];

export const PAGE_SIZE = 10;
export const PAGE_SIZE_OPTIONS = [10, 20, 50];

export const SALARY_CURRENCIES = [
  { value: 'INR', label: 'INR (\u20b9)' },
  { value: 'USD', label: 'USD ($)' },
  { value: 'EUR', label: 'EUR (\u20ac)' },
  { value: 'GBP', label: 'GBP (\u00a3)' },
];

export const SALARY_PERIODS = [
  { value: 'per month', label: 'per month' },
  { value: 'per year', label: 'per year' },
  { value: 'LPA', label: 'LPA' },
];

export const CURRENCY_SYMBOLS = {
  INR: '\u20b9',
  USD: '$',
  EUR: '\u20ac',
  GBP: '\u00a3',
};
