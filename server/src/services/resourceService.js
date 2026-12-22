import mongoose from 'mongoose';
import Resource from '../models/Resource.js';
import { AppError } from '../utils/AppError.js';

function assertValidId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, 'Invalid resource ID');
  }
}

function toPublicResource(doc) {
  if (!doc) return doc;
  const result = { ...(doc.toObject ? doc.toObject() : doc) };
  delete result.__v;
  delete result.user;
  return result;
}

/** All resume versions and quick links of one user, newest first per kind. */
export async function listResources(userId) {
  const resources = await Resource.find({ user: userId })
    .sort({ updatedAt: -1 })
    .select('-user -__v')
    .lean();
  return resources.map(toPublicResource);
}

export async function createResource(userId, payload) {
  const resource = await Resource.create({ ...payload, user: userId });
  return toPublicResource(resource);
}

export async function updateResource(userId, id, payload) {
  assertValidId(id);
  const resource = await Resource.findOneAndUpdate(
    { _id: id, user: userId },
    { $set: payload },
    { new: true, runValidators: true }
  )
    .select('-user -__v')
    .lean();
  if (!resource) {
    throw new AppError(404, 'Resource not found');
  }
  return toPublicResource(resource);
}

export async function deleteResource(userId, id) {
  assertValidId(id);
  const resource = await Resource.findOneAndDelete({ _id: id, user: userId })
    .select('-user -__v')
    .lean();
  if (!resource) {
    throw new AppError(404, 'Resource not found');
  }
  return toPublicResource(resource);
}
