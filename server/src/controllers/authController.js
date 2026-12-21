import { isProduction, env } from '../config/env.js';
import {
  changePassword as changePasswordService,
  deleteAccount as deleteAccountService,
  getUserById,
  loginUser,
  registerUser,
  revokeAllSessions,
  signToken,
  updateUserProfile,
} from '../services/authService.js';
import {
  buildGoogleAuthUrl,
  createOAuthState,
  getGoogleProfile,
  isGoogleOAuthConfigured,
  loginWithGoogle,
} from '../services/googleOAuthService.js';
import { AppError } from '../utils/AppError.js';

const OAUTH_STATE_COOKIE = 'oauth_state';
const OAUTH_STATE_PATH = '/api/auth/google';
const OAUTH_STATE_MAX_AGE = 10 * 60 * 1000; // 10 minutes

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

function cookieForUser(res, user) {
  const token = signToken(user.id, user.tokenVersion || 0);
  res.cookie(env.COOKIE_NAME, token, cookieOptions());
}

// First allowed client origin, used as the post-login redirect base.
function clientBaseUrl() {
  const origin = env.CLIENT_ORIGIN.split(',')
    .map((value) => value.trim())
    .filter(Boolean)[0];
  return (origin || 'http://localhost:5173').replace(/\/+$/, '');
}

function parseStateCookie(value) {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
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

export async function updateProfile(req, res) {
  const user = await updateUserProfile(req.user._id, req.body);
  return res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: { user },
  });
}

export async function changePassword(req, res) {
  const { user, tokenVersion } = await changePasswordService(req.user._id, req.body);
  // Old tokens are now invalid; give this device a fresh cookie so it stays logged in.
  res.cookie(env.COOKIE_NAME, signToken(user.id, tokenVersion), cookieOptions());
  return res.status(200).json({
    success: true,
    message: 'Password updated successfully',
    data: { user },
  });
}

export async function deleteAccount(req, res) {
  await deleteAccountService(req.user._id);
  clearAuthCookie(res);
  return res.status(200).json({
    success: true,
    message: 'Account deleted successfully',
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

/**
 * Password reset request. No mail service is configured in this project yet,
 * so the endpoint validates the email and always answers with the same generic
 * message (it never reveals whether an account exists).
 */
export async function forgotPassword(req, res) {
  return res.status(200).json({
    success: true,
    message: 'If an account exists for this email, password reset instructions will be sent.',
    data: { mailerConfigured: false },
  });
}

/** Public: tells the client which sign-in methods are set up on this server. */
export function authProviders(_req, res) {
  return res.status(200).json({
    success: true,
    message: 'Auth providers fetched successfully',
    data: { google: isGoogleOAuthConfigured() },
  });
}

/**
 * Starts Google OAuth 2.0. Stores a random state value in an HTTP-only cookie
 * to protect the callback against cross-site request forgery.
 */
export async function googleStart(req, res) {
  const from = req.query.from === 'register' ? 'register' : 'login';
  const base = clientBaseUrl();

  if (!isGoogleOAuthConfigured()) {
    return res.redirect(`${base}/${from}?oauthError=google_not_configured`);
  }

  const state = createOAuthState();
  res.cookie(OAUTH_STATE_COOKIE, JSON.stringify({ state, from }), {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: OAUTH_STATE_PATH,
    maxAge: OAUTH_STATE_MAX_AGE,
  });
  return res.redirect(buildGoogleAuthUrl(state));
}

/**
 * Google OAuth callback. Exchanges the code, logs in or creates the user and
 * redirects back to the app. Every failure goes back to the auth page with an
 * "oauthError" code that the page shows as a clean inline message.
 */
export async function googleCallback(req, res) {
  const base = clientBaseUrl();
  const stateCookie = parseStateCookie(req.cookies?.[OAUTH_STATE_COOKIE]);
  const from = stateCookie?.from === 'register' ? 'register' : 'login';

  const fail = (code) => {
    res.clearCookie(OAUTH_STATE_COOKIE, { path: OAUTH_STATE_PATH });
    return res.redirect(`${base}/${from}?oauthError=${code}`);
  };

  if (!isGoogleOAuthConfigured()) {
    return fail('google_not_configured');
  }
  if (req.query.error) {
    return fail(req.query.error === 'access_denied' ? 'google_cancelled' : 'google_failed');
  }
  if (!req.query.code || !req.query.state || !stateCookie || req.query.state !== stateCookie.state) {
    return fail('google_state');
  }

  try {
    const profile = await getGoogleProfile(String(req.query.code));
    const user = await loginWithGoogle(profile);
    res.clearCookie(OAUTH_STATE_COOKIE, { path: OAUTH_STATE_PATH });
    cookieForUser(res, user);
    return res.redirect(`${base}/dashboard`);
  } catch (error) {
    return fail(error?.statusCode === 409 ? 'google_email_conflict' : 'google_failed');
  }
}
