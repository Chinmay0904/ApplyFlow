import { describe, expect, it } from 'vitest';
import { api } from './helpers.js';
import User from '../src/models/User.js';
import { loginWithGoogle } from '../src/services/googleOAuthService.js';

const profile = {
  googleId: 'google-user-123',
  email: 'google.user@example.com',
  emailVerified: true,
  name: 'Google User',
  avatarUrl: 'https://example.com/avatar.png',
};

describe('Google OAuth and password reset request', () => {
  it('redirects to the auth page with a clear code when Google OAuth is not configured', async () => {
    const response = await api().get('/api/auth/google?from=register');

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe(
      'http://localhost:5173/register?oauthError=google_not_configured'
    );
  });

  it('reports a cancelled Google consent', async () => {
    const response = await api().get('/api/auth/google/callback?error=access_denied');

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe(
      'http://localhost:5173/login?oauthError=google_not_configured'
    );
  });

  it('creates a Google-only user without a local password', async () => {
    const user = await loginWithGoogle(profile);

    expect(user.provider).toBe('google');
    expect(user.googleId).toBe(profile.googleId);
    expect(user.avatarUrl).toBe(profile.avatarUrl);

    const saved = await User.findById(user._id).select('+password');
    expect(saved.password).toBeUndefined();
  });

  it('logs in a returning Google user and fills an empty avatar', async () => {
    const created = await User.create({
      name: 'Google User',
      email: profile.email,
      provider: 'google',
      googleId: profile.googleId,
    });

    const user = await loginWithGoogle(profile);

    expect(String(user._id)).toBe(String(created._id));
    expect(user.avatarUrl).toBe(profile.avatarUrl);
  });

  it('links an existing local account with the same verified email and keeps password login', async () => {
    const registered = await api().post('/api/auth/register').send({
      name: 'Local User',
      email: profile.email,
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    expect(registered.status).toBe(201);

    const linked = await loginWithGoogle(profile);
    expect(linked.provider).toBe('both');
    expect(linked.googleId).toBe(profile.googleId);
    expect(linked.avatarUrl).toBe(profile.avatarUrl);

    const login = await api()
      .post('/api/auth/login')
      .send({ email: profile.email, password: 'Password123' });
    expect(login.status).toBe(200);
    expect(login.body.data.user.provider).toBe('both');
  });

  it('rejects an unverified Google email', async () => {
    await expect(loginWithGoogle({ ...profile, emailVerified: false })).rejects.toThrow(
      /not verified/i
    );
  });

  it('rejects linking when the email belongs to a different Google account', async () => {
    await User.create({
      name: 'Other User',
      email: profile.email,
      provider: 'google',
      googleId: 'another-google-id',
    });

    await expect(loginWithGoogle(profile)).rejects.toMatchObject({ statusCode: 409 });
  });

  it('rejects password login for a Google-only account with a clear message', async () => {
    await loginWithGoogle(profile);

    const response = await api()
      .post('/api/auth/login')
      .send({ email: profile.email, password: 'Password123' });

    expect(response.status).toBe(401);
    expect(response.body.message).toMatch(/Google sign-in/);
  });

  it('answers password reset requests without revealing whether the account exists', async () => {
    const response = await api()
      .post('/api/auth/forgot-password')
      .send({ email: 'anyone@example.com' });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toMatch(/If an account exists/i);
    expect(response.body.data.mailerConfigured).toBe(false);

    const invalid = await api().post('/api/auth/forgot-password').send({ email: 'not-an-email' });
    expect(invalid.status).toBe(400);
  });
});
