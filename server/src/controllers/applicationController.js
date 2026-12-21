import {
  createApplication,
  deleteApplication,
  exportApplicationsCsv,
  getApplicationById,
  getApplicationForCalendar,
  importApplicationsCsv,
  listApplications,
  updateApplication,
} from '../services/applicationService.js';
import { buildFollowUpIcs } from '../utils/ics.js';
import { isValidTimezone } from '../utils/dateUtils.js';
import { AppError } from '../utils/AppError.js';

export async function list(req, res) {
  const result = await listApplications(req.user._id, req.validatedQuery);
  return res.status(200).json({
    success: true,
    message: 'Applications fetched successfully',
    data: result.items,
    pagination: result.pagination,
  });
}

export async function getOne(req, res) {
  const application = await getApplicationById(req.user._id, req.params.id);
  return res.status(200).json({
    success: true,
    message: 'Application fetched successfully',
    data: application,
  });
}

export async function create(req, res) {
  const application = await createApplication(req.user._id, req.body);
  return res.status(201).json({
    success: true,
    message: 'Application created successfully',
    data: application,
  });
}

export async function update(req, res) {
  const application = await updateApplication(req.user._id, req.params.id, req.body);
  return res.status(200).json({
    success: true,
    message: 'Application updated successfully',
    data: application,
  });
}

export async function remove(req, res) {
  const application = await deleteApplication(req.user._id, req.params.id);
  return res.status(200).json({
    success: true,
    message: 'Application deleted successfully',
    data: application,
  });
}

export async function exportCsv(req, res) {
  const csv = await exportApplicationsCsv(req.user._id);
  const filename = `applyflow-applications-${new Date().toISOString().slice(0, 10)}.csv`;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  return res.status(200).send(csv);
}

export async function importCsv(req, res) {
  const result = await importApplicationsCsv(req.user._id, req.body.csv);
  const message =
    result.imported > 0
      ? `Imported ${result.imported} of ${result.totalRows} applications`
      : 'No applications were imported';
  return res.status(200).json({
    success: true,
    message,
    data: result,
  });
}

export async function calendar(req, res) {
  const application = await getApplicationForCalendar(req.user._id, req.params.id);
  const tz = typeof req.query.tz === 'string' ? req.query.tz.trim() : '';
  if (tz && !isValidTimezone(tz)) {
    throw new AppError(400, 'Timezone must be a valid IANA timezone name');
  }
  // The client sends the user's saved timezone (or the browser timezone) so timed
  // events land at the right instant. Without tz the old floating-time format is kept.
  const ics = buildFollowUpIcs(application, new Date(), tz || undefined);
  const slug =
    application.companyName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'application';
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="applyflow-${slug}.ics"`);
  return res.status(200).send(ics);
}
