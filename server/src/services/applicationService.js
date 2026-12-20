import mongoose from 'mongoose';
import Application from '../models/Application.js';
import { AppError } from '../utils/AppError.js';
import { TERMINAL_STATUSES } from '../utils/constants.js';
import { addDaysUTC, startOfTodayUTC } from '../utils/dateUtils.js';

/**
 * Remove internal fields before returning an application to the client.
 */
export function toPublicApplication(doc) {
  if (!doc) return doc;
  const result = { ...doc };
  delete result.__v;
  delete result.user;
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
    const today = startOfTodayUTC();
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
  const application = await Application.create({ ...payload, user: userId });
  return toPublicApplication(application.toObject());
}

export async function updateApplication(userId, id, payload) {
  assertValidId(id);
  const application = await Application.findOneAndUpdate(
    { _id: id, user: userId },
    { $set: payload },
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
