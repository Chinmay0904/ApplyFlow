import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Application from '../models/Application.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const SALT_ROUNDS = 10;

export function sanitizeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    provider: user.provider || 'local',
    avatarUrl: user.avatarUrl || '',
    avatarColor: user.avatarColor || 'indigo',
    currency: user.currency || 'INR',
    timezone: user.timezone || '',
    createdAt: user.createdAt,
  };
}

/**
 * Sign a JWT for the user. `tv` (token version) is checked on every request,
 * so incrementing it on the user document ends all existing sessions.
 */
export function signToken(userId, tokenVersion = 0) {
  return jwt.sign({ sub: String(userId), tv: tokenVersion }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

export async function registerUser({ name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await User.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    throw new AppError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: passwordHash,
    });
    return { user: sanitizeUser(user), tokenVersion: user.tokenVersion || 0 };
  } catch (error) {
    // Handle two simultaneous registrations with the same email.
    if (error?.code === 11000) {
      throw new AppError(409, 'An account with this email already exists');
    }
    throw error;
  }
}

export async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user) {
    throw new AppError(401, 'Invalid email or password');
  }

  if (!user.password) {
    throw new AppError(401, 'This account uses Google sign-in. Use "Sign in with Google" instead.');
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new AppError(401, 'Invalid email or password');
  }

  return { user: sanitizeUser(user), tokenVersion: user.tokenVersion || 0 };
}

export async function getUserById(id) {
  const user = await User.findById(id);
  if (!user) {
    throw new AppError(401, 'Account no longer exists. Please log in again.');
  }
  return sanitizeUser(user);
}

export async function updateUserProfile(userId, payload) {
  const updates = {};
  if (payload.name !== undefined) updates.name = payload.name.trim();
  if (payload.currency !== undefined) updates.currency = payload.currency;
  if (payload.timezone !== undefined) updates.timezone = payload.timezone;
  if (payload.avatarColor !== undefined) updates.avatarColor = payload.avatarColor;

  const user = await User.findByIdAndUpdate(
    userId,
    { $set: updates },
    { new: true, runValidators: true }
  );
  if (!user) {
    throw new AppError(401, 'Account no longer exists. Please log in again.');
  }
  return sanitizeUser(user);
}

/**
 * Change the password of a local account, or set a first password for a
 * Google-only account. A new token version ends every old session; the
 * controller issues a fresh cookie for the current device.
 */
export async function changePassword(userId, { currentPassword = '', newPassword }) {
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw new AppError(401, 'Account no longer exists. Please log in again.');
  }

  const hasLocalPassword = Boolean(user.password);
  if (hasLocalPassword) {
    if (!currentPassword) {
      throw new AppError(400, 'Current password is required', [
        { field: 'currentPassword', message: 'Current password is required' },
      ]);
    }
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      throw new AppError(400, 'Current password is incorrect', [
        { field: 'currentPassword', message: 'Current password is incorrect' },
      ]);
    }
  }

  user.password = await bcrypt.hash(newPassword, SALT_ROUNDS);
  if (!hasLocalPassword) user.provider = 'both';
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  return { user: sanitizeUser(user), tokenVersion: user.tokenVersion };
}

/** Delete the account and every application that belongs to it. */
export async function deleteAccount(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError(401, 'Account no longer exists. Please log in again.');
  }
  await Application.deleteMany({ user: user._id });
  await User.deleteOne({ _id: user._id });
  return sanitizeUser(user);
}

/**
 * End every existing session of the user by incrementing the token version.
 * All tokens signed before this call stop working immediately.
 */
export async function revokeAllSessions(userId) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $inc: { tokenVersion: 1 } },
    { new: true }
  );
  if (!user) {
    throw new AppError(401, 'Account no longer exists. Please log in again.');
  }
  return sanitizeUser(user);
}
