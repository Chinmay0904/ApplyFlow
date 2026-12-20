import request from 'supertest';
import app from '../src/app.js';

export const api = () => request(app);

/** Cookie-aware client (keeps the auth cookie between requests). */
export const agent = () => request.agent(app);

export const validUser = {
  name: 'Test Student',
  email: 'student@example.com',
  password: 'Password123',
  confirmPassword: 'Password123',
};

export function applicationPayload(overrides = {}) {
  return {
    companyName: 'Frigga Cloud Labs',
    jobRole: 'Software Developer Intern',
    jobType: 'Internship',
    workMode: 'Remote',
    location: 'Pune, India',
    applicationDate: '2026-12-01',
    ...overrides,
  };
}

/**
 * Registers a user and returns the session cookie agent (keeps cookies).
 */
export async function registerAndLogin(user = validUser) {
  const agent = request.agent(app);
  const response = await agent.post('/api/auth/register').send(user);
  if (response.status !== 201) {
    throw new Error(`Registration failed in test helper: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return { agent, user: response.body.data.user };
}

export function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

export function addDays(dateString, days) {
  const date = new Date(`${dateString}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
