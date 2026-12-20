import mongoose from 'mongoose';
import Application from '../models/Application.js';
import { APPLICATION_STATUSES, TERMINAL_STATUSES } from '../utils/constants.js';
import { addDaysUTC, startOfTodayUTC } from '../utils/dateUtils.js';
import { toPublicApplication } from './applicationService.js';

/**
 * Build the dashboard summary from real MongoDB records of one user.
 * No numbers are hardcoded: every value comes from an aggregation or query.
 */
export async function getDashboardSummary(userId) {
  const userObjectId = new mongoose.Types.ObjectId(String(userId));
  const today = startOfTodayUTC();
  const tomorrow = addDaysUTC(today, 1);
  const openStatuses = { $nin: TERMINAL_STATUSES };

  const [statusCounts, activity, recent, upcoming, dueToday, overdue] = await Promise.all([
    Application.aggregate([
      { $match: { user: userObjectId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.aggregate([
      { $match: { user: userObjectId } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$applicationDate', timezone: 'UTC' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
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

  return {
    total,
    byStatus,
    activity: activity.slice(-30).map((entry) => ({ date: entry._id, count: entry.count })),
    recentApplications: recent.map(toPublicApplication),
    upcomingFollowUps: upcoming.map(toPublicApplication),
    dueTodayFollowUps: dueToday.map(toPublicApplication),
    overdueFollowUps: overdue.map(toPublicApplication),
  };
}
