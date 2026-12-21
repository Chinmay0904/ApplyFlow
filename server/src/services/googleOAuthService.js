import crypto from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';

export function isGoogleOAuthConfigured() {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.GOOGLE_CALLBACK_URL);
}

export function createOAuthState() {
  return crypto.randomBytes(24).toString('hex');
}

export function buildGoogleAuthUrl(state) {
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: env.GOOGLE_CALLBACK_URL,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    access_type: 'online',
    prompt: 'select_account',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

/**
 * Exchange the authorization code for tokens and return the verified Google profile.
 */
export async function getGoogleProfile(code) {
  const client = new OAuth2Client(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    env.GOOGLE_CALLBACK_URL
  );

  let tokens;
  try {
    ({ tokens } = await client.getToken(code));
  } catch {
    throw new AppError(401, 'Google sign-in failed. Please try again.');
  }

  if (!tokens?.id_token) {
    throw new AppError(401, 'Google did not return an identity token.');
  }

  let payload;
  try {
    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch {
    throw new AppError(401, 'Google sign-in could not be verified.');
  }

  if (!payload?.sub || !payload.email) {
    throw new AppError(401, 'Google did not share an email address for this account.');
  }

  return {
    googleId: payload.sub,
    email: payload.email.trim().toLowerCase(),
    emailVerified: payload.email_verified === true,
    name: (payload.name || payload.email.split('@')[0]).trim().slice(0, 100),
    avatarUrl: payload.picture || '',
  };
}

/**
 * Find or create the user for a verified Google profile.
 * - Returning Google users log straight in; an empty avatar is filled from Google.
 * - An existing email/password account with the same verified email is linked safely.
 * - New users are created with provider "google" and no local password.
 */
export async function loginWithGoogle(profile) {
  if (!profile.emailVerified) {
    throw new AppError(403, 'Your Google email address is not verified.');
  }

  const byGoogleId = await User.findOne({ googleId: profile.googleId });
  if (byGoogleId) {
    if (!byGoogleId.avatarUrl && profile.avatarUrl) {
      byGoogleId.avatarUrl = profile.avatarUrl;
      await byGoogleId.save();
    }
    return byGoogleId;
  }

  const byEmail = await User.findOne({ email: profile.email });
  if (byEmail) {
    if (byEmail.googleId && byEmail.googleId !== profile.googleId) {
      throw new AppError(409, 'This email is already linked to a different Google account.');
    }
    const updates = {
      googleId: profile.googleId,
      provider: (byEmail.provider || 'local') === 'google' ? 'google' : 'both',
    };
    if (!byEmail.avatarUrl && profile.avatarUrl) {
      updates.avatarUrl = profile.avatarUrl;
    }
    // findOneAndUpdate avoids re-validating the hidden password field of local accounts.
    const linked = await User.findOneAndUpdate({ _id: byEmail._id }, { $set: updates }, { new: true });
    return linked;
  }

  try {
    return await User.create({
      name: profile.name,
      email: profile.email,
      provider: 'google',
      googleId: profile.googleId,
      avatarUrl: profile.avatarUrl,
    });
  } catch (error) {
    // Two simultaneous callbacks for the same new user: use the document that won the race.
    if (error?.code === 11000) {
      const existing = await User.findOne({
        $or: [{ googleId: profile.googleId }, { email: profile.email }],
      });
      if (existing) return existing;
    }
    throw error;
  }
}
