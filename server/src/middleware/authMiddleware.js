import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Requires a valid JWT in an HTTP-only cookie.
 * The user is always loaded from MongoDB, so the frontend can never
 * pick the user id used by the API.
 */
export const authMiddleware = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[env.COOKIE_NAME];

  if (!token) {
    throw new AppError(401, 'Authentication required. Please log in.');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw new AppError(401, 'Your session is invalid or expired. Please log in again.');
  }

  if (!payload?.sub || !mongoose.isValidObjectId(payload.sub)) {
    throw new AppError(401, 'Your session is invalid or expired. Please log in again.');
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new AppError(401, 'Account no longer exists. Please log in again.');
  }

  // "Sign out everywhere" increments tokenVersion, which invalidates old tokens.
  if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
    throw new AppError(401, 'Your session has ended. Please log in again.');
  }

  req.user = user;
  next();
});
