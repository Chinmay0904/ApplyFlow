import mongoose from 'mongoose';
import Application from '../models/Application.js';
import { APPLICATION_STATUSES, TERMINAL_STATUSES } from '../utils/constants.js';
import { addDaysUTC, startOfTodayInTimezone } from '../utils/dateUtils.js';
import { toPublicApplication } from './applicationService.js';

/**
 * Build the dashboard summary from real MongoDB records of one user.
 * No numbers are hardcoded: every value comes from an aggregation or query.
 * "Today" is resolved in the user's timezone (tz) and falls back to UTC.
 */
export async function getDashboardSummary(userId, tz = 'UTC') {
  const userObjectId = new mongoose.Types.ObjectId(String(userId));
  const today = startOfTodayInTimezone(tz);
  const tomorrow = addDaysUTC(today, 1);
  const openStatuses = { $nin: TERMINAL_STATUSES };

  const [statusCounts, activityRows, recent, upcoming, dueToday, overdue] = await Promise.all([
    Application.aggregate([
      { $match: { user: userObjectId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.aggregate([
      { $match: { user: userObjectId } },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$applicationDate', timezone: 'UTC' } },
            status: '$status',
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.date': 1 } },
    ]),
    Application.find({ user: userObjectId }).sort({ createdAt: -1 }).limit(5).select('-user -__v').lean(),
    Application.find({ user: userObjectId, followUpDate: { $gte: tomorrow }, status: openStatuses })
      .sort({ followUpDate: 1, createdAt: -1 })
      .limit(10)
      .select('-user -__v')
      .lean(),
    Application.find({
      user: userObjectId,
      followUpDate: { $gte: today, $lt: tomorrow },
      status: openStatuses,
    })
      .sort({ followUpDate: 1 })
      .limit(20)
      .select('-user -__v')
      .lean(),
    Application.find({
      user: userObjectId,
      followUpDate: { $ne: null, $lt: today },
      status: openStatuses,
    })
      .sort({ followUpDate: 1 })
      .limit(20)
      .select('-user -__v')
      .lean(),
  ]);

  const countMap = new Map(statusCounts.map((entry) => [entry._id, entry.count]));
  const byStatus = APPLICATION_STATUSES.map((status) => ({
    status,
    count: countMap.get(status) || 0,
  }));
  const total = byStatus.reduce((sum, entry) => sum + entry.count, 0);

  // Group per day, with a status breakdown for the activity chart tooltip.
  const activityMap = new Map();
  for (const row of activityRows) {
    const { date, status } = row._id;
    if (!activityMap.has(date)) activityMap.set(date, { count: 0, byStatus: {} });
    const entry = activityMap.get(date);
    entry.count += row.count;
    entry.byStatus[status] = row.count;
  }
  const activity = Array.from(activityMap, ([date, value]) => ({
    date,
    count: value.count,
    byStatus: value.byStatus,
  })).slice(-30);

  return {
    total,
    byStatus,
    activity,
    recentApplications: recent.map(toPublicApplication),
    upcomingFollowUps: upcoming.map(toPublicApplication),
    dueTodayFollowUps: dueToday.map(toPublicApplication),
    overdueFollowUps: overdue.map(toPublicApplication),
  };
}

/** Number of overdue plus due-today follow-ups, for the sidebar count pill. */
export async function getFollowUpCount(userId, tz = 'UTC') {
  const userObjectId = new mongoose.Types.ObjectId(String(userId));
  const today = startOfTodayInTimezone(tz);
  const tomorrow = addDaysUTC(today, 1);
  const openStatuses = { $nin: TERMINAL_STATUSES };

  const [overdue, dueToday] = await Promise.all([
    Application.countDocuments({
      user: userObjectId,
      followUpDate: { $ne: null, $lt: today },
      status: openStatuses,
    }),
    Application.countDocuments({
      user: userObjectId,
      followUpDate: { $gte: today, $lt: tomorrow },
      status: openStatuses,
    }),
  ]);

  return { overdue, dueToday, total: overdue + dueToday };
}
