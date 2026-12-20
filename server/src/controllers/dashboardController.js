import { getDashboardSummary } from '../services/dashboardService.js';

export async function summary(req, res) {
  const data = await getDashboardSummary(req.user._id);
  return res.status(200).json({
    success: true,
    message: 'Dashboard summary fetched successfully',
    data,
  });
}
