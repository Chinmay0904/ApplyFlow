import { z } from 'zod';
import { APPLICATION_STATUSES, JOB_TYPES, WORK_MODES } from '../utils/constants.js';
import { isValidDateOnly, parseDateOnly } from '../utils/dateUtils.js';

const dateOnlyField = (label) =>
  z
    .string({ required_error: `${label} is required` })
    .trim()
    .refine(isValidDateOnly, {
      message: `${label} must be a valid date in YYYY-MM-DD format`,
    })
    .transform((value) => parseDateOnly(value));

const enumField = (values, label) =>
  z.enum(values, {
    errorMap: () => ({ message: `${label} must be one of: ${values.join(', ')}` }),
  });

const sourceUrlField = z
  .string()
  .trim()
  .max(500, 'Source URL must be at most 500 characters')
  .refine(
    (value) => {
      if (value === '') return true;
      try {
        const url = new URL(value);
        return url.protocol === 'http:' || url.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Source URL must be a valid http(s) URL' }
  );

const followUpDateField = z.preprocess(
  (value) => (value === '' || value === null ? null : value),
  z.union([z.null(), dateOnlyField('Follow-up date')]).optional()
);

const followUpTimeField = z.preprocess(
  (value) => (value === '' || value === null ? null : value),
  z
    .union([
      z.null(),
      z
        .string()
        .trim()
        .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Follow-up time must be in HH:mm format (24-hour)'),
    ])
    .optional()
);

// Shared fields for create, update and CSV import.
const applicationFieldsSchema = z.object({
  companyName: z
    .string({ required_error: 'Company name is required' })
    .trim()
    .min(1, 'Company name is required')
    .max(120, 'Company name must be at most 120 characters'),
  jobRole: z
    .string({ required_error: 'Job role is required' })
    .trim()
    .min(1, 'Job role is required')
    .max(120, 'Job role must be at most 120 characters'),
  jobType: enumField(JOB_TYPES, 'Job type'),
  workMode: enumField(WORK_MODES, 'Work mode'),
  location: z.string().trim().max(120, 'Location must be at most 120 characters').optional(),
  jobDescription: z
    .string()
    .trim()
    .max(5000, 'Job description must be at most 5000 characters')
    .optional(),
  sourceUrl: z.preprocess((value) => (value === null ? '' : value), sourceUrlField.optional()),
  salary: z.string().trim().max(100, 'Salary must be at most 100 characters').optional(),
  salaryCurrency: z.preprocess(
    (value) => (value === null ? '' : value),
    z
      .enum(['', 'INR', 'USD', 'EUR', 'GBP'], {
        errorMap: () => ({ message: 'Salary currency must be one of: INR, USD, EUR, GBP' }),
      })
      .optional()
  ),
  salaryPeriod: z.preprocess(
    (value) => (value === null ? '' : value),
    z
      .enum(['', 'per month', 'per year', 'LPA'], {
        errorMap: () => ({ message: 'Salary period must be one of: per month, per year, LPA' }),
      })
      .optional()
  ),
  applicationDate: dateOnlyField('Application date'),
  status: enumField(APPLICATION_STATUSES, 'Status').optional(),
  followUpDate: followUpDateField,
  followUpTime: followUpTimeField,
  notes: z.string().trim().max(5000, 'Notes must be at most 5000 characters').optional(),
});

export const createApplicationSchema = applicationFieldsSchema.superRefine((data, ctx) => {
  if (data.followUpTime && !data.followUpDate) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['followUpTime'],
      message: 'Set a follow-up date before adding a follow-up time',
    });
  }
});

export const updateApplicationSchema = applicationFieldsSchema
  .partial()
  .superRefine((data, ctx) => {
    if (!Object.values(data).some((value) => value !== undefined)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [],
        message: 'At least one field must be provided to update',
      });
      return;
    }
    if (data.followUpTime && data.followUpDate === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['followUpTime'],
        message: 'Set a follow-up date before adding a follow-up time',
      });
    }
  });

export const importCsvSchema = z.object({
  csv: z
    .string({ required_error: 'CSV content is required' })
    .min(1, 'CSV content is required')
    .max(500000, 'CSV file is too large (maximum 500 KB)'),
});

const optionalQueryEnum = (values, label) =>
  z.preprocess(
    (value) => (value === '' || value === undefined || value === null ? undefined : value),
    z
      .enum(values, {
        errorMap: () => ({ message: `${label} must be one of: ${values.join(', ')}` }),
      })
      .optional()
  );

const queryNumber = (defaultValue, max, label) =>
  z.preprocess(
    (value) => (value === '' || value === undefined || value === null ? undefined : value),
    z.coerce
      .number({ invalid_type_error: `${label} must be a number` })
      .int(`${label} must be a whole number`)
      .min(1, `${label} must be at least 1`)
      .max(max, `${label} must be at most ${max}`)
      .default(defaultValue)
  );

export const applicationQuerySchema = z.object({
  search: z.string().trim().max(100, 'Search text is too long').optional(),
  status: optionalQueryEnum(APPLICATION_STATUSES, 'Status'),
  jobType: optionalQueryEnum(JOB_TYPES, 'Job type'),
  workMode: optionalQueryEnum(WORK_MODES, 'Work mode'),
  followUp: optionalQueryEnum(['upcoming', 'today', 'overdue'], 'Follow-up filter'),
  sort: z.preprocess(
    (value) => (value === '' || value === undefined || value === null ? undefined : value),
    z
      .enum(['newest', 'oldest', 'followUp'], {
        errorMap: () => ({ message: 'Sort must be one of: newest, oldest, followUp' }),
      })
      .default('newest')
  ),
  page: queryNumber(1, 100000, 'Page'),
  limit: queryNumber(8, 100, 'Limit'),
  // IANA timezone used to decide which follow-ups are overdue, due today or upcoming.
  tz: z
    .string()
    .trim()
    .max(64, 'Timezone name is too long')
    .refine(
      (value) => {
        try {
          new Intl.DateTimeFormat('en-US', { timeZone: value });
          return true;
        } catch {
          return false;
        }
      },
      { message: 'Timezone must be a valid IANA timezone name' }
    )
    .optional(),
});
