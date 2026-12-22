import { describe, expect, it, vi } from 'vitest';
import bcrypt from 'bcrypt';
import User from '../src/models/User.js';
import { agent, api, registerAndLogin, validUser } from './helpers.js';

describe('Authentication', () => {
  it('registers a new user, sets an HTTP-only cookie and hashes the password', async () => {
    const response = await api().post('/api/auth/register').send(validUser);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Account created successfully');
    expect(response.body.data.user).toMatchObject({
      name: validUser.name,
      email: validUser.email,
    });
    expect(response.body.data.user).not.toHaveProperty('password');

    const setCookie = response.headers['set-cookie']?.join(';') || '';
    expect(setCookie).toContain('token=');
    expect(setCookie.toLowerCase()).toContain('httponly');

    const saved = await User.findOne({ email: validUser.email }).select('+password');
    expect(saved).not.toBeNull();
    expect(saved.password).not.toBe(validUser.password);
    expect(saved.password.startsWith('$2')).toBe(true);
    expect(await bcrypt.compare(validUser.password, saved.password)).toBe(true);
  });

  it('normalizes the email to lowercase', async () => {
    const response = await api()
      .post('/api/auth/register')
      .send({ ...validUser, email: 'Student@Example.COM' });

    expect(response.status).toBe(201);
    expect(response.body.data.user.email).toBe('student@example.com');
  });

  it('rejects invalid registration data', async () => {
    const cases = [
      { ...validUser, name: 'A' },
      { ...validUser, email: 'not-an-email' },
      { ...validUser, password: 'short', confirmPassword: 'short' },
      { ...validUser, confirmPassword: 'Different123' },
      { name: 'Only Name' },
    ];

    for (const payload of cases) {
      const response = await api().post('/api/auth/register').send(payload);
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(typeof response.body.message).toBe('string');
    }
  });

  it('rejects duplicate emails (case-insensitive)', async () => {
    await api().post('/api/auth/register').send(validUser);
    const response = await api()
      .post('/api/auth/register')
      .send({ ...validUser, email: 'STUDENT@example.com' });

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toMatch(/already exists/i);
  });

  it('logs in with valid credentials and returns the current user', async () => {
    await api().post('/api/auth/register').send(validUser);

    const agentClient = agent();
    const login = await agentClient.post('/api/auth/login').send({
      email: validUser.email,
      password: validUser.password,
    });
    expect(login.status).toBe(200);
    expect(login.body.data.user.email).toBe(validUser.email);
    expect(login.headers['set-cookie']?.join(';')).toContain('HttpOnly');

    const me = await agentClient.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe(validUser.email);
    expect(me.body.data.user).not.toHaveProperty('password');
  });

  it('rejects invalid login credentials with a generic message', async () => {
    await api().post('/api/auth/register').send(validUser);

    const wrongPassword = await api()
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'WrongPassword1' });
    expect(wrongPassword.status).toBe(401);
    expect(wrongPassword.body.message).toBe('Invalid email or password');

    const unknownEmail = await api()
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'Password123' });
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body.message).toBe('Invalid email or password');
  });

  it('sends a generic reset response and consumes the development reset token once', async () => {
    const account = await registerAndLogin({ ...validUser, email: 'reset@example.com' });
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    try {
      const unknown = await api().post('/api/auth/forgot-password').send({ email: 'absent@example.com' });
      const requested = await api().post('/api/auth/forgot-password').send({ email: 'reset@example.com' });
      expect(unknown.body.message).toBe(requested.body.message);
      expect(requested.status).toBe(200);

      const url = new URL(info.mock.calls[0][0].split(': ').slice(1).join(': '));
      const token = url.searchParams.get('token');
      const reset = await api().post('/api/auth/reset-password').send({
        token,
        password: 'NewPassword123',
        confirmPassword: 'NewPassword123',
      });
      expect(reset.status).toBe(200);
      expect((await api().post('/api/auth/reset-password').send({
        token,
        password: 'AnotherPassword123',
        confirmPassword: 'AnotherPassword123',
      })).status).toBe(400);
      expect((await api().post('/api/auth/login').send({
        email: 'reset@example.com', password: validUser.password,
      })).status).toBe(401);
      expect((await api().post('/api/auth/login').send({
        email: 'reset@example.com', password: 'NewPassword123',
      })).status).toBe(200);
      expect((await account.agent.get('/api/auth/me')).status).toBe(401);
    } finally {
      info.mockRestore();
    }
  });

  it('logs out by clearing the cookie', async () => {
    const { agent } = await registerAndLogin();
    const logout = await agent.post('/api/auth/logout');

    expect(logout.status).toBe(200);
    const setCookie = logout.headers['set-cookie']?.join(';') || '';
    expect(setCookie).toMatch(/token=;/);

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(401);
  });

  it('blocks unauthenticated access to protected endpoints', async () => {
    const endpoints = [
      ['get', '/api/auth/me'],
      ['get', '/api/applications'],
      ['get', '/api/dashboard/summary'],
      ['post', '/api/applications'],
    ];

    for (const [method, url] of endpoints) {
      const response = await api()[method](url).send({});
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    }
  });

  it('rejects a tampered or invalid token cookie', async () => {
    const response = await api()
      .get('/api/auth/me')
      .set('Cookie', 'token=this.is.not.a.valid.jwt');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });
});
