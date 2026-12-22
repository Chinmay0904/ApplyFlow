import mongoose from 'mongoose';
import Application from '../models/Application.js';
import { AppError } from '../utils/AppError.js';
import { TERMINAL_STATUSES } from '../utils/constants.js';
import { addDaysUTC, startOfTodayInTimezone } from '../utils/dateUtils.js';
import { parseCsv, toCsv } from '../utils/csv.js';
import { createApplicationSchema } from '../validators/applicationValidators.js';

/**
 * Remove internal fields before returning an application to the client.
 */
export function toPublicApplication(doc) {
  if (!doc) return doc;
  const result = { ...doc };
  delete result.__v;
  delete result.user;
  if (result.followUpTime === undefined) result.followUpTime = null;
  return result;
}

function assertValidId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, 'Invalid application ID');
  }
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Column order used for CSV export and accepted (by name) on CSV import.
const CSV_FIELDS = [
  'companyName',
  'jobRole',
  'jobType',
  'location',
  'workMode',
  'sourceUrl',
  'salary',
  'applicationDate',
  'status',
  'followUpDate',
  'followUpTime',
  'notes',
  'jobDescription',
];
const REQUIRED_CSV_HEADERS = ['companyName', 'jobRole', 'jobType', 'workMode', 'applicationDate'];
const MAX_IMPORT_ROWS = 1000;
const MAX_REPORTED_ERRORS = 20;

function toDateOnlyString(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

function buildFilter(userId, query) {
  const filter = { user: userId };

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ companyName: regex }, { jobRole: regex }];
  }
  if (query.status) filter.status = query.status;
  if (query.jobType) filter.jobType = query.jobType;
  if (query.workMode) filter.workMode = query.workMode;

  if (query.followUp) {
    const today = startOfTodayInTimezone(query.tz || 'UTC');
    const tomorrow = addDaysUTC(today, 1);

    // Follow-ups for closed applications (Rejected/Withdrawn) are not tracked.
    filter.status = filter.status || { $nin: TERMINAL_STATUSES };
    if (query.followUp === 'overdue') {
      filter.followUpDate = { $ne: null, $lt: today };
    } else if (query.followUp === 'today') {
      filter.followUpDate = { $gte: today, $lt: tomorrow };
    } else {
      filter.followUpDate = { $gte: tomorrow };
    }
  }

  return filter;
}

export async function listApplications(userId, query) {
  const filter = buildFilter(userId, query);
  const { page, limit, sort } = query;
  const skip = (page - 1) * limit;

  let items;
  if (sort === 'followUp') {
    // Upcoming follow-ups first; applications without a follow-up date go last.
    const pipeline = [
      { $match: filter },
      {
        $addFields: {
          __sortFollowUp: {
            $ifNull: ['$followUpDate', new Date('2999-12-31T00:00:00.000Z')],
          },
        },
      },
      { $sort: { __sortFollowUp: 1, createdAt: -1 } },
      { $skip: skip },
      { $limit: limit },
      { $project: { __sortFollowUp: 0, __v: 0, user: 0 } },
    ];
    items = await Application.aggregate(pipeline);
  } else {
    const sortOption = sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };
    items = await Application.find(filter)
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .select('-user -__v')
      .lean();
  }

  const total = await Application.countDocuments(filter);
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    items: items.map(toPublicApplication),
    pagination: { page, limit, total, totalPages },
  };
}

export async function getApplicationById(userId, id) {
  assertValidId(id);
  const application = await Application.findOne({ _id: id, user: userId })
    .select('-user -__v')
    .lean();
  if (!application) {
    throw new AppError(404, 'Application not found');
  }
  return toPublicApplication(application);
}

export async function createApplication(userId, payload) {
  const application = await Application.create({
    ...payload,
    user: userId,
    activityLog: [{ type: 'created', message: 'Application created' }],
  });
  return toPublicApplication(application.toObject());
}

export async function updateApplication(userId, id, payload) {
  assertValidId(id);
  const existing = await Application.findOne({ _id: id, user: userId });
  if (!existing) {
    throw new AppError(404, 'Application not found');
  }

  const update = { ...payload };
  const activityLog = [];

  const sameDate = (a, b) => (a ? new Date(a).toISOString().slice(0, 10) : null) ===
    (b ? new Date(b).toISOString().slice(0, 10) : null);
  const hasFollowUpChange =
    (update.followUpDate !== undefined && !sameDate(existing.followUpDate, update.followUpDate)) ||
    (update.followUpTime !== undefined && (existing.followUpTime || null) !== update.followUpTime);

  if (update.followUpDate === null) {
    // Clearing the follow-up date also clears the follow-up time.
    if (update.followUpTime === undefined) update.followUpTime = null;
  } else if (update.followUpDate === undefined) {
    // The date stays the same, so a time is only valid if a date already exists.
    if (update.followUpTime && !existing.followUpDate) {
      throw new AppError(400, 'Set a follow-up date before adding a follow-up time', [
        { field: 'followUpTime', message: 'Set a follow-up date before adding a follow-up time' },
      ]);
    }
  }

  if (update.status !== undefined && update.status !== existing.status) {
    activityLog.push({
      type: 'status_changed',
      message: `Status changed from ${existing.status} to ${update.status}`,
      fromValue: existing.status,
      toValue: update.status,
    });
  }
  if (hasFollowUpChange) {
    const completed = Boolean(existing.followUpDate) && update.followUpDate === null;
    activityLog.push({
      type: completed ? 'follow_up_completed' : 'follow_up_updated',
      message: completed ? 'Follow-up completed' : 'Follow-up date or time updated',
      fromValue: existing.followUpDate ? { date: existing.followUpDate, time: existing.followUpTime || null } : null,
      toValue: update.followUpDate === undefined
        ? { date: existing.followUpDate, time: update.followUpTime || null }
        : update.followUpDate
          ? { date: update.followUpDate, time: update.followUpTime ?? existing.followUpTime ?? null }
          : null,
    });
  }
  if (update.notes !== undefined && update.notes !== existing.notes) {
    activityLog.push({ type: 'notes_updated', message: 'Personal notes updated' });
  }
  const knownFields = new Set(['status', 'followUpDate', 'followUpTime', 'notes']);
  if (Object.keys(update).some((key) => !knownFields.has(key))) {
    activityLog.push({ type: 'details_edited', message: 'Application details edited' });
  }

  const updateOperation = { $set: update };
  if (activityLog.length) updateOperation.$push = { activityLog: { $each: activityLog } };
  const application = await Application.findOneAndUpdate(
    { _id: id, user: userId },
    updateOperation,
    { new: true, runValidators: true }
  )
    .select('-user -__v')
    .lean();
  if (!application) {
    throw new AppError(404, 'Application not found');
  }
  return toPublicApplication(application);
}

export async function deleteApplication(userId, id) {
  assertValidId(id);
  const application = await Application.findOneAndDelete({ _id: id, user: userId })
    .select('-user -__v')
    .lean();
  if (!application) {
    throw new AppError(404, 'Application not found');
  }
  return toPublicApplication(application);
}

/** Application data needed for a calendar file (owner only, follow-up date required). */
export async function getApplicationForCalendar(userId, id) {
  const application = await getApplicationById(userId, id);
  if (!application.followUpDate) {
    throw new AppError(400, 'Set a follow-up date before downloading a calendar file');
  }
  return application;
}

/** Export all applications of one user as CSV text (newest first). */
export async function exportApplicationsCsv(userId) {
  const applications = await Application.find({ user: userId })
    .sort({ createdAt: -1 })
    .select('-user -__v')
    .lean();

  const rows = applications.map((application) => ({
    companyName: application.companyName,
    jobRole: application.jobRole,
    jobType: application.jobType,
    location: application.location || '',
    workMode: application.workMode,
    sourceUrl: application.sourceUrl || '',
    salary: application.salary || '',
    applicationDate: toDateOnlyString(application.applicationDate),
    status: application.status,
    followUpDate: toDateOnlyString(application.followUpDate),
    followUpTime: application.followUpTime || '',
    notes: application.notes || '',
    jobDescription: application.jobDescription || '',
  }));

  return toCsv(CSV_FIELDS, rows);
}

/**
 * Import applications from CSV text.
 * Rows are validated with the same Zod schema as the API.
 * Valid rows are saved; invalid rows are skipped and reported by row number
 * (row 1 is the header, so the first data row is row 2).
 */
export async function importApplicationsCsv(userId, csvText) {
  const rows = parseCsv(csvText);
  if (rows.length === 0) {
    throw new AppError(400, 'CSV file is empty');
  }

  const [headerRow, ...dataRows] = rows;
  const columnByHeader = new Map();
  headerRow.forEach((header, index) => {
    const name = header.trim().toLowerCase();
    if (name && !columnByHeader.has(name)) columnByHeader.set(name, index);
  });

  const missingHeaders = REQUIRED_CSV_HEADERS.filter((header) => !columnByHeader.has(header.toLowerCase()));
  if (missingHeaders.length > 0) {
    throw new AppError(400, `CSV is missing required columns: ${missingHeaders.join(', ')}`);
  }

  if (dataRows.length === 0) {
    throw new AppError(400, 'CSV file has no data rows to import');
  }

  if (dataRows.length > MAX_IMPORT_ROWS) {
    throw new AppError(400, `CSV can contain at most ${MAX_IMPORT_ROWS} data rows in one import`);
  }

  const errors = [];
  const validRows = [];

  dataRows.forEach((cells, index) => {
    const rowNumber = index + 2;
    const raw = {};

    for (const field of CSV_FIELDS) {
      const columnIndex = columnByHeader.get(field.toLowerCase());
      if (columnIndex === undefined) continue;
      raw[field] = (cells[columnIndex] ?? '').trim();
    }

    // Empty optional cells behave like an empty form field.
    if (raw.status === '') delete raw.status;
    if (raw.followUpDate === '') raw.followUpDate = null;
    if (raw.followUpTime === '') raw.followUpTime = null;

    const parsed = createApplicationSchema.safeParse(raw);
    if (!parsed.success) {
      errors.push({
        row: rowNumber,
        message: parsed.error.issues[0]?.message || 'Invalid row',
      });
      return;
    }

    validRows.push({ rowNumber, data: parsed.data });
  });

  let imported = 0;
  for (const item of validRows) {
    try {
      await Application.create({ ...item.data, user: userId });
      imported += 1;
    } catch (error) {
      errors.push({ row: item.rowNumber, message: error.message || 'Could not save this row' });
    }
  }

  errors.sort((a, b) => a.row - b.row);

  return {
    totalRows: dataRows.length,
    imported,
    skipped: dataRows.length - imported,
    errors: errors.slice(0, MAX_REPORTED_ERRORS),
  };
}
