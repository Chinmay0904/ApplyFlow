import { isProduction, env } from '../config/env.js';
import {
  getUserById,
  loginUser,
  registerUser,
  revokeAllSessions,
  signToken,
} from '../services/authService.js';
import { AppError } from '../utils/AppError.js';

function cookieOptions() {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  };
}

function clearAuthCookie(res) {
  const { maxAge: _maxAge, ...clearOptions } = cookieOptions();
  res.clearCookie(env.COOKIE_NAME, clearOptions);
}

function sendAuthResponse(res, statusCode, message, user, tokenVersion = 0) {
  const token = signToken(user.id, tokenVersion);
  res.cookie(env.COOKIE_NAME, token, cookieOptions());
  return res.status(statusCode).json({
    success: true,
    message,
    data: { user },
  });
}

export async function register(req, res) {
  const { name, email, password } = req.body;
  const { user, tokenVersion } = await registerUser({ name, email, password });
  return sendAuthResponse(res, 201, 'Account created successfully', user, tokenVersion);
}

export async function login(req, res) {
  const { email, password } = req.body;
  const { user, tokenVersion } = await loginUser({ email, password });
  return sendAuthResponse(res, 200, 'Logged in successfully', user, tokenVersion);
}

export async function logout(_req, res) {
  clearAuthCookie(res);
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully',
    data: {},
  });
}

export async function logoutAll(req, res) {
  await revokeAllSessions(req.user._id);
  clearAuthCookie(res);
  return res.status(200).json({
    success: true,
    message: 'Logged out from all devices successfully',
    data: {},
  });
}

export async function getMe(req, res) {
  if (!req.user) {
    throw new AppError(401, 'Authentication required. Please log in.');
  }
  const user = await getUserById(req.user._id);
  return res.status(200).json({
    success: true,
    message: 'Current user fetched successfully',
    data: { user },
  });
}
