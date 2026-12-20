import {
  createApplication,
  deleteApplication,
  getApplicationById,
  listApplications,
  updateApplication,
} from '../services/applicationService.js';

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
