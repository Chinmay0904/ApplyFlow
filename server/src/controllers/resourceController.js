import {
  createResource,
  deleteResource,
  listResources,
  updateResource,
} from '../services/resourceService.js';

export async function list(req, res) {
  const resources = await listResources(req.user._id);
  return res.status(200).json({
    success: true,
    message: 'Resources fetched successfully',
    data: resources,
  });
}

export async function create(req, res) {
  const resource = await createResource(req.user._id, req.body);
  return res.status(201).json({
    success: true,
    message: 'Resource created successfully',
    data: resource,
  });
}

export async function update(req, res) {
  const resource = await updateResource(req.user._id, req.params.id, req.body);
  return res.status(200).json({
    success: true,
    message: 'Resource updated successfully',
    data: resource,
  });
}

export async function remove(req, res) {
  const resource = await deleteResource(req.user._id, req.params.id);
  return res.status(200).json({
    success: true,
    message: 'Resource deleted successfully',
    data: resource,
  });
}
