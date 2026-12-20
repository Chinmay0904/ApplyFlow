import { describe, expect, it } from 'vitest';
import { addDays, applicationPayload, registerAndLogin, todayUTC } from './helpers.js';

async function createApp(agent, overrides = {}) {
  const response = await agent.post('/api/applications').send(applicationPayload(overrides));
  expect(response.status).toBe(201);
  return response.body.data;
}

describe('Dashboard summary', () => {
  it('returns a real empty summary for a new user', async () => {
    const { agent } = await registerAndLogin();
    const response = await agent.get('/api/dashboard/summary');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.total).toBe(0);
    expect(response.body.data.byStatus).toHaveLength(7);
    expect(response.body.data.byStatus.every((entry) => entry.count === 0)).toBe(true);
    expect(response.body.data.activity).toEqual([]);
    expect(response.body.data.recentApplications).toEqual([]);
    expect(response.body.data.upcomingFollowUps).toEqual([]);
    expect(response.body.data.overdueFollowUps).toEqual([]);
  });

  it('calculates status counts, activity, recent applications and follow-ups from the database', async () => {
    const { agent } = await registerAndLogin();
    const today = todayUTC();

    await createApp(agent, { companyName: 'Applied Co', status: 'Applied', applicationDate: addDays(today, -3) });
    await createApp(agent, { companyName: 'Assessment Co', status: 'Assessment', applicationDate: addDays(today, -3) });
    await createApp(agent, { companyName: 'Interview Co', status: 'Interview', applicationDate: addDays(today, -1) });
    await createApp(agent, { companyName: 'Offer Co', status: 'Offer', applicationDate: today });
    await createApp(agent, { companyName: 'Rejected Co', status: 'Rejected', applicationDate: today });

    // Follow-ups (all with today's application date)
    await createApp(agent, { companyName: 'Overdue Co', status: 'Applied', applicationDate: today, followUpDate: addDays(today, -2) });
    await createApp(agent, { companyName: 'Today Co', status: 'Interview', applicationDate: today, followUpDate: today });
    await createApp(agent, { companyName: 'Upcoming Co', status: 'Assessment', applicationDate: today, followUpDate: addDays(today, 4) });
    await createApp(agent, { companyName: 'Closed Follow-up Co', status: 'Rejected', applicationDate: today, followUpDate: addDays(today, -6) });

    const response = await agent.get('/api/dashboard/summary');
    expect(response.status).toBe(200);
    const data = response.body.data;

    expect(data.total).toBe(9);
    const counts = Object.fromEntries(data.byStatus.map((entry) => [entry.status, entry.count]));
    expect(counts).toEqual({
      Wishlist: 0,
      Applied: 2,
      Assessment: 2,
      Interview: 2,
      Offer: 1,
      Rejected: 2,
      Withdrawn: 0,
    });

    // Activity groups by application date.
    const activity = Object.fromEntries(data.activity.map((entry) => [entry.date, entry.count]));
    expect(activity[addDays(today, -3)]).toBe(2);
    expect(activity[addDays(today, -1)]).toBe(1);
    expect(activity[today]).toBe(6);

    // Recent applications: newest first, limited to 5.
    expect(data.recentApplications).toHaveLength(5);
    expect(data.recentApplications[0].companyName).toBe('Closed Follow-up Co');

    // Follow-up lists exclude closed applications.
    expect(data.overdueFollowUps.map((a) => a.companyName)).toEqual(['Overdue Co']);
    expect(data.dueTodayFollowUps.map((a) => a.companyName)).toEqual(['Today Co']);
    expect(data.upcomingFollowUps.map((a) => a.companyName)).toEqual(['Upcoming Co']);
  });

  it('updates the summary after create, update and delete', async () => {
    const { agent } = await registerAndLogin();
    const created = await createApp(agent, { status: 'Applied' });

    let summary = await agent.get('/api/dashboard/summary');
    expect(summary.body.data.total).toBe(1);
    expect(summary.body.data.byStatus.find((s) => s.status === 'Applied').count).toBe(1);

    await agent.patch(`/api/applications/${created._id}`).send({ status: 'Offer' });
    summary = await agent.get('/api/dashboard/summary');
    expect(summary.body.data.byStatus.find((s) => s.status === 'Applied').count).toBe(0);
    expect(summary.body.data.byStatus.find((s) => s.status === 'Offer').count).toBe(1);

    await agent.delete(`/api/applications/${created._id}`);
    summary = await agent.get('/api/dashboard/summary');
    expect(summary.body.data.total).toBe(0);
    expect(summary.body.data.recentApplications).toEqual([]);
  });

  it('never includes another user\u2019s applications in the summary', async () => {
    const first = await registerAndLogin();
    await createApp(first.agent, { status: 'Offer' });

    const second = await registerAndLogin({
      name: 'Other User',
      email: 'other@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });

    const summary = await second.agent.get('/api/dashboard/summary');
    expect(summary.status).toBe(200);
    expect(summary.body.data.total).toBe(0);
    expect(summary.body.data.recentApplications).toEqual([]);
  });
});
