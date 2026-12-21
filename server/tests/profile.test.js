import { describe, expect, it } from 'vitest';
import Application from '../src/models/Application.js';
import User from '../src/models/User.js';
import { api, registerAndLogin, validUser, applicationPayload } from './helpers.js';
import { loginWithGoogle } from '../src/services/googleOAuthService.js';

describe('Profile, password and account', () => {
  it('returns profile defaults for a new user', async () => {
    const { agent } = await registerAndLogin();
    const me = await agent.get('/api/auth/me');

    expect(me.status).toBe(200);
    expect(me.body.data.user).toMatchObject({
      provider: 'local',
      currency: 'INR',
      timezone: '',
      avatarColor: 'indigo',
      avatarUrl: '',
    });
  });

  it('updates name, currency, timezone and avatar colour and reflects them in /me', async () => {
    const { agent } = await registerAndLogin();

    const update = await agent.patch('/api/auth/profile').send({
      name: 'Updated Name',
      currency: 'USD',
      timezone: 'Asia/Kolkata',
      avatarColor: 'emerald',
    });
    expect(update.status).toBe(200);
    expect(update.body.data.user).toMatchObject({
      name: 'Updated Name',
      currency: 'USD',
      timezone: 'Asia/Kolkata',
      avatarColor: 'emerald',
    });

    const me = await agent.get('/api/auth/me');
    expect(me.body.data.user.name).toBe('Updated Name');
    expect(me.body.data.user.currency).toBe('USD');
    expect(me.body.data.user.timezone).toBe('Asia/Kolkata');
    expect(me.body.data.user.avatarColor).toBe('emerald');
  });

  it('rejects invalid profile updates', async () => {
    const { agent } = await registerAndLogin();

    const cases = [
      { name: 'A' },
      { currency: 'EUR' },
      { timezone: 'Not/AZone' },
      { avatarColor: 'black' },
      {},
    ];
    for (const body of cases) {
      const response = await agent.patch('/api/auth/profile').send(body);
      expect(response.status).toBe(400);
    }

    const anonymous = await api().patch('/api/auth/profile').send({ name: 'No Session' });
    expect(anonymous.status).toBe(401);
  });

  it('changes the password with the correct current password and keeps the current session', async () => {
    const { agent } = await registerAndLogin();

    const wrong = await agent
      .post('/api/auth/change-password')
      .send({ currentPassword: 'WrongPass123', newPassword: 'NewPassword456', confirmPassword: 'NewPassword456' });
    expect(wrong.status).toBe(400);
    expect(wrong.body.message).toMatch(/Current password is incorrect/i);

    const changed = await agent
      .post('/api/auth/change-password')
      .send({ currentPassword: 'Password123', newPassword: 'NewPassword456', confirmPassword: 'NewPassword456' });
    expect(changed.status).toBe(200);
    expect(changed.headers['set-cookie']?.join(';')).toContain('token=');

    // The current device stays logged in with the fresh cookie.
    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);

    // The old password no longer works; the new one does.
    const oldLogin = await api()
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'Password123' });
    expect(oldLogin.status).toBe(401);

    const newLogin = await api()
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'NewPassword456' });
    expect(newLogin.status).toBe(200);
  });

  it('rejects mismatched or short new passwords', async () => {
    const { agent } = await registerAndLogin();

    const mismatch = await agent
      .post('/api/auth/change-password')
      .send({ currentPassword: 'Password123', newPassword: 'NewPassword456', confirmPassword: 'Different456' });
    expect(mismatch.status).toBe(400);

    const short = await agent
      .post('/api/auth/change-password')
      .send({ currentPassword: 'Password123', newPassword: 'short', confirmPassword: 'short' });
    expect(short.status).toBe(400);
  });

  it('lets a Google-only user set a password without a current password', async () => {
    const googleProfile = {
      googleId: 'google-set-pass',
      email: 'google.pass@example.com',
      emailVerified: true,
      name: 'Google Pass',
      avatarUrl: '',
    };
    await loginWithGoogle(googleProfile);
    const user = await User.findOne({ email: googleProfile.email });

    // Simulate a session for the Google user with a valid token cookie.
    const { signToken } = await import('../src/services/authService.js');
    const agent = api();
    const token = signToken(user.id, user.tokenVersion || 0);

    const setPassword = await agent
      .post('/api/auth/change-password')
      .set('Cookie', `token=${token}`)
      .send({ newPassword: 'GooglePass123', confirmPassword: 'GooglePass123' });
    expect(setPassword.status).toBe(200);
    expect(setPassword.body.data.user.provider).toBe('both');

    const login = await api()
      .post('/api/auth/login')
      .send({ email: googleProfile.email, password: 'GooglePass123' });
    expect(login.status).toBe(200);
  });

  it('deletes the account and all of its applications and clears the cookie', async () => {
    const { agent } = await registerAndLogin();
    const created = await agent.post('/api/applications').send(applicationPayload());
    expect(created.status).toBe(201);

    const other = await registerAndLogin({
      name: 'Other Student',
      email: 'other@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    await other.agent.post('/api/applications').send(applicationPayload({ companyName: 'Keep Me' }));

    const deleted = await agent.delete('/api/auth/account');
    expect(deleted.status).toBe(200);
    expect(deleted.headers['set-cookie']?.join(';')).toMatch(/token=;/);

    expect(await User.findOne({ email: validUser.email })).toBeNull();
    expect(await Application.countDocuments({})).toBe(1);
    expect(await Application.countDocuments({ companyName: 'Keep Me' })).toBe(1);

    const after = await agent.get('/api/auth/me');
    expect(after.status).toBe(401);
  });
});
