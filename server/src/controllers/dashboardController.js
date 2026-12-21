import { getDashboardSummary, getFollowUpCount } from '../services/dashboardService.js';

export async function summary(req, res) {
  const data = await getDashboardSummary(req.user._id, req.query.tz || 'UTC');
  return res.status(200).json({
    success: true,
    message: 'Dashboard summary fetched successfully',
    data,
  });
}

export async function followUpCount(req, res) {
  const data = await getFollowUpCount(req.user._id, req.query.tz || 'UTC');
  return res.status(200).json({
    success: true,
    message: 'Follow-up count fetched successfully',
    data,
  });
}
