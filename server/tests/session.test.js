import { describe, expect, it } from 'vitest';
import { agent, api, validUser } from './helpers.js';

async function registerWithCookie() {
  const client = agent();
  const response = await client.post('/api/auth/register').send(validUser);
  expect(response.status).toBe(201);
  const cookie = response.headers['set-cookie'][0].split(';')[0];
  return { client, cookie };
}

describe('Sign out everywhere (session revocation)', () => {
  it('invalidates all existing tokens immediately, including tokens on other devices', async () => {
    const { client, cookie } = await registerWithCookie();

    // A second device logs in and gets its own token.
    const otherDevice = agent();
    const secondLogin = await otherDevice.post('/api/auth/login').send({
      email: validUser.email,
      password: validUser.password,
    });
    expect(secondLogin.status).toBe(200);
    const secondCookie = secondLogin.headers['set-cookie'][0].split(';')[0];

    expect((await client.get('/api/auth/me')).status).toBe(200);
    expect((await otherDevice.get('/api/auth/me')).status).toBe(200);

    const logoutAll = await client.post('/api/auth/logout-all');
    expect(logoutAll.status).toBe(200);
    expect(logoutAll.body.message).toBe('Logged out from all devices successfully');
    expect(logoutAll.headers['set-cookie']?.join(';')).toMatch(/token=;/);

    // Both old tokens are now rejected.
    const oldCookie = await api().get('/api/auth/me').set('Cookie', cookie);
    expect(oldCookie.status).toBe(401);
    expect(oldCookie.body.message).toBe('Your session has ended. Please log in again.');

    const oldOtherCookie = await api().get('/api/auth/me').set('Cookie', secondCookie);
    expect(oldOtherCookie.status).toBe(401);

    const protectedRoute = await api().get('/api/applications').set('Cookie', cookie);
    expect(protectedRoute.status).toBe(401);

    // Logging in again works and gives a fresh valid session.
    const newLogin = await api()
      .post('/api/auth/login')
      .send({ email: validUser.email, password: validUser.password });
    expect(newLogin.status).toBe(200);
    const freshCookie = newLogin.headers['set-cookie'][0].split(';')[0];
    const me = await api().get('/api/auth/me').set('Cookie', freshCookie);
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe(validUser.email);

    // Old cookies stay invalid even after the new login.
    expect((await api().get('/api/auth/me').set('Cookie', cookie)).status).toBe(401);
  });

  it('requires authentication', async () => {
    const response = await api().post('/api/auth/logout-all');
    expect(response.status).toBe(401);
  });
});
