import { describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import Application from '../src/models/Application.js';
import { addDays, applicationPayload, registerAndLogin, todayUTC } from './helpers.js';

async function createApp(agent, overrides = {}) {
  return agent.post('/api/applications').send(applicationPayload(overrides));
}

describe('Applications CRUD', () => {
  it('creates an application and stores it in MongoDB for the logged-in user', async () => {
    const { agent, user } = await registerAndLogin();
    const response = await createApp(agent, { notes: 'Referred by senior' });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Application created successfully');
    expect(response.body.data).toMatchObject({
      companyName: 'Frigga Cloud Labs',
      jobRole: 'Software Developer Intern',
      jobType: 'Internship',
      workMode: 'Remote',
      status: 'Applied',
      notes: 'Referred by senior',
    });
    expect(response.body.data).not.toHaveProperty('user');
    expect(response.body.data).not.toHaveProperty('__v');

    const saved = await Application.findById(response.body.data._id);
    expect(saved).not.toBeNull();
    expect(String(saved.user)).toBe(user.id);
    expect(response.body.data.activityLog).toHaveLength(1);
    expect(response.body.data.activityLog[0]).toMatchObject({ type: 'created', message: 'Application created' });
  });

  it('validates required fields, enums, dates and URLs', async () => {
    const { agent } = await registerAndLogin();

    const missingFields = await agent.post('/api/applications').send({});
    expect(missingFields.status).toBe(400);
    expect(missingFields.body.success).toBe(false);

    const missingCompany = await createApp(agent, { companyName: '' });
    expect(missingCompany.status).toBe(400);

    const invalidStatus = await createApp(agent, { status: 'Hired' });
    expect(invalidStatus.status).toBe(400);
    expect(invalidStatus.body.message).toMatch(/Status must be one of/i);

    const invalidJobType = await createApp(agent, { jobType: 'Contract' });
    expect(invalidJobType.status).toBe(400);

    const invalidWorkMode = await createApp(agent, { workMode: 'Moon base' });
    expect(invalidWorkMode.status).toBe(400);

    const invalidDate = await createApp(agent, { applicationDate: 'not-a-date' });
    expect(invalidDate.status).toBe(400);
    expect(invalidDate.body.message).toMatch(/Application date/i);

    const impossibleDate = await createApp(agent, { applicationDate: '2024-02-31' });
    expect(impossibleDate.status).toBe(400);

    const invalidFollowUp = await createApp(agent, { followUpDate: '2026-13-45' });
    expect(invalidFollowUp.status).toBe(400);

    const invalidUrl = await createApp(agent, { sourceUrl: 'javascript:alert(1)' });
    expect(invalidUrl.status).toBe(400);
    expect(invalidUrl.body.message).toMatch(/Source URL/i);

    const notAUrl = await createApp(agent, { sourceUrl: 'not a url' });
    expect(notAUrl.status).toBe(400);

    const validUrl = await createApp(agent, { sourceUrl: 'https://friggacloud.com/careers' });
    expect(validUrl.status).toBe(201);
    expect(validUrl.body.data.sourceUrl).toBe('https://friggacloud.com/careers');
  });

  it('rejects invalid IDs and missing applications', async () => {
    const { agent } = await registerAndLogin();

    const invalidId = await agent.get('/api/applications/not-an-id');
    expect(invalidId.status).toBe(400);
    expect(invalidId.body.message).toBe('Invalid application ID');

    const invalidUpdateId = await agent.patch('/api/applications/123').send({ status: 'Offer' });
    expect(invalidUpdateId.status).toBe(400);

    const missingId = new mongoose.Types.ObjectId().toString();
    const missing = await agent.get(`/api/applications/${missingId}`);
    expect(missing.status).toBe(404);
    expect(missing.body.message).toBe('Application not found');

    const missingUpdate = await agent.patch(`/api/applications/${missingId}`).send({ status: 'Offer' });
    expect(missingUpdate.status).toBe(404);

    const missingDelete = await agent.delete(`/api/applications/${missingId}`);
    expect(missingDelete.status).toBe(404);
  });

  it('reads a single application with full details', async () => {
    const { agent } = await registerAndLogin();
    const created = await createApp(agent, {
      jobDescription: 'Build MERN features',
      salary: '25,000 per month',
      followUpDate: '2026-12-20',
      notes: 'Round 1 scheduled',
    });

    const response = await agent.get(`/api/applications/${created.body.data._id}`);
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      companyName: 'Frigga Cloud Labs',
      jobDescription: 'Build MERN features',
      salary: '25,000 per month',
      notes: 'Round 1 scheduled',
    });
    expect(response.body.data.followUpDate.slice(0, 10)).toBe('2026-12-20');
  });

  it('persists status, follow-up, notes, and detail edit events', async () => {
    const { agent } = await registerAndLogin();
    const created = await createApp(agent, { followUpDate: addDays(todayUTC(), 3) });
    const id = created.body.data._id;
    await agent.patch(`/api/applications/${id}`).send({ status: 'Interview' });
    await agent.patch(`/api/applications/${id}`).send({ followUpDate: addDays(todayUTC(), 5) });
    await agent.patch(`/api/applications/${id}`).send({ notes: 'Call recruiter' });
    await agent.patch(`/api/applications/${id}`).send({ location: 'Remote' });
    const details = await agent.get(`/api/applications/${id}`);

    expect(details.status).toBe(200);
    expect(details.body.data.activityLog.map((entry) => entry.type)).toEqual([
      'created', 'status_changed', 'follow_up_updated', 'notes_updated', 'details_edited',
    ]);
  });

  it('updates an application and validates the update payload', async () => {
    const { agent } = await registerAndLogin();
    const created = await createApp(agent);
    const id = created.body.data._id;

    const update = await agent.patch(`/api/applications/${id}`).send({
      status: 'Assessment',
      followUpDate: '2026-12-25',
      notes: 'Online coding test',
    });
    expect(update.status).toBe(200);
    expect(update.body.message).toBe('Application updated successfully');
    expect(update.body.data.status).toBe('Assessment');
    expect(update.body.data.followUpDate.slice(0, 10)).toBe('2026-12-25');
    expect(update.body.data.notes).toBe('Online coding test');

    const clearFollowUp = await agent.patch(`/api/applications/${id}`).send({ followUpDate: null });
    expect(clearFollowUp.status).toBe(200);
    expect(clearFollowUp.body.data.followUpDate).toBeNull();

    const invalidStatus = await agent.patch(`/api/applications/${id}`).send({ status: 'Hired' });
    expect(invalidStatus.status).toBe(400);

    const emptyBody = await agent.patch(`/api/applications/${id}`).send({});
    expect(emptyBody.status).toBe(400);

    const emptyCompany = await agent.patch(`/api/applications/${id}`).send({ companyName: '' });
    expect(emptyCompany.status).toBe(400);
  });

  it('deletes an application', async () => {
    const { agent } = await registerAndLogin();
    const created = await createApp(agent);
    const id = created.body.data._id;

    const response = await agent.delete(`/api/applications/${id}`);
    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Application deleted successfully');

    const after = await agent.get(`/api/applications/${id}`);
    expect(after.status).toBe(404);
    expect(await Application.countDocuments()).toBe(0);
  });

  it('isolates data: a second user cannot read, update or delete the first user\u2019s application', async () => {
    const first = await registerAndLogin();
    const created = await createApp(first.agent, { companyName: 'Private Company' });
    const id = created.body.data._id;

    const second = await registerAndLogin({
      name: 'Second User',
      email: 'second@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });

    const list = await second.agent.get('/api/applications');
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(0);
    expect(list.body.pagination.total).toBe(0);

    const read = await second.agent.get(`/api/applications/${id}`);
    expect(read.status).toBe(404);

    const patch = await second.agent.patch(`/api/applications/${id}`).send({ status: 'Rejected' });
    expect(patch.status).toBe(404);

    const remove = await second.agent.delete(`/api/applications/${id}`);
    expect(remove.status).toBe(404);

    // The first user's record is unchanged.
    const original = await first.agent.get(`/api/applications/${id}`);
    expect(original.status).toBe(200);
    expect(original.body.data.status).toBe('Applied');

    // A user id supplied by the client is ignored.
    const spoof = await second.agent
      .post('/api/applications')
      .send(applicationPayload({ user: first.user.id }));
    expect(spoof.status).toBe(201);
    const saved = await Application.findById(spoof.body.data._id);
    expect(String(saved.user)).toBe(second.user.id);
    expect(await Application.countDocuments({ user: first.user.id })).toBe(1);
  });
});

describe('Applications search, filter, sort and pagination', () => {
  async function seed(agent) {
    const seedData = [
      { companyName: 'Frigga Cloud Labs', jobRole: 'Software Developer Intern', status: 'Applied', jobType: 'Internship', followUpDate: addDays(todayUTC(), 3) },
      { companyName: 'Zeta Systems', jobRole: 'Backend Engineer', status: 'Interview', jobType: 'Full-Time', followUpDate: addDays(todayUTC(), 1) },
      { companyName: 'Acme Corp', jobRole: 'Frontend Intern', status: 'Assessment', jobType: 'Internship', followUpDate: null },
      { companyName: 'Nova Tech', jobRole: 'Data Analyst', status: 'Offer', jobType: 'Part-Time', followUpDate: addDays(todayUTC(), -1) },
    ];
    const ids = [];
    for (const item of seedData) {
      const response = await createApp(agent, item);
      ids.push(response.body.data._id);
    }
    return ids;
  }

  it('searches by company name and job role (case-insensitive)', async () => {
    const { agent } = await registerAndLogin();
    await seed(agent);

    const byCompany = await agent.get('/api/applications').query({ search: 'frigga' });
    expect(byCompany.status).toBe(200);
    expect(byCompany.body.data).toHaveLength(1);
    expect(byCompany.body.data[0].companyName).toBe('Frigga Cloud Labs');

    const byRole = await agent.get('/api/applications').query({ search: 'engineer' });
    expect(byRole.body.data).toHaveLength(1);
    expect(byRole.body.data[0].jobRole).toBe('Backend Engineer');

    // Regex characters are escaped and do not crash or match everything.
    const regexInput = await agent.get('/api/applications').query({ search: '.*' });
    expect(regexInput.status).toBe(200);
    expect(regexInput.body.data).toHaveLength(0);
  });

  it('filters by status and job type', async () => {
    const { agent } = await registerAndLogin();
    await seed(agent);

    const byStatus = await agent.get('/api/applications').query({ status: 'Interview' });
    expect(byStatus.body.data).toHaveLength(1);
    expect(byStatus.body.data[0].companyName).toBe('Zeta Systems');

    const byType = await agent.get('/api/applications').query({ jobType: 'Internship' });
    expect(byType.body.data).toHaveLength(2);

    const invalidFilter = await agent.get('/api/applications').query({ status: 'Unknown' });
    expect(invalidFilter.status).toBe(400);
  });

  it('sorts newest first, oldest first and by upcoming follow-up', async () => {
    const { agent } = await registerAndLogin();
    await seed(agent);

    const newest = await agent.get('/api/applications').query({ sort: 'newest' });
    expect(newest.body.data[0].companyName).toBe('Nova Tech');

    const oldest = await agent.get('/api/applications').query({ sort: 'oldest' });
    expect(oldest.body.data[0].companyName).toBe('Frigga Cloud Labs');

    const followUp = await agent.get('/api/applications').query({ sort: 'followUp' });
    expect(followUp.body.data.map((item) => item.companyName)).toEqual([
      'Nova Tech', // yesterday (already past, first in ascending order)
      'Zeta Systems', // tomorrow
      'Frigga Cloud Labs', // in 3 days
      'Acme Corp', // no follow-up date goes last
    ]);
  });

  it('paginates results and reports pagination metadata', async () => {
    const { agent } = await registerAndLogin();
    await seed(agent);

    const page1 = await agent.get('/api/applications').query({ page: 1, limit: 2 });
    expect(page1.status).toBe(200);
    expect(page1.body.data).toHaveLength(2);
    expect(page1.body.pagination).toEqual({ page: 1, limit: 2, total: 4, totalPages: 2 });

    const page2 = await agent.get('/api/applications').query({ page: 2, limit: 2 });
    expect(page2.body.data).toHaveLength(2);
    expect(page2.body.data[0]._id).not.toBe(page1.body.data[0]._id);

    const page3 = await agent.get('/api/applications').query({ page: 3, limit: 2 });
    expect(page3.body.data).toHaveLength(0);

    const badLimit = await agent.get('/api/applications').query({ limit: 500 });
    expect(badLimit.status).toBe(400);
  });

  it('filters follow-ups into overdue, today and upcoming', async () => {
    const { agent } = await registerAndLogin();
    const today = todayUTC();
    await createApp(agent, { companyName: 'Overdue Co', followUpDate: addDays(today, -2) });
    await createApp(agent, { companyName: 'Today Co', followUpDate: today });
    await createApp(agent, { companyName: 'Upcoming Co', followUpDate: addDays(today, 2) });
    await createApp(agent, { companyName: 'No Date Co' });
    // Closed applications are not tracked for follow-up.
    await createApp(agent, { companyName: 'Closed Co', status: 'Rejected', followUpDate: addDays(today, -5) });

    const overdue = await agent.get('/api/applications').query({ followUp: 'overdue' });
    expect(overdue.body.data.map((a) => a.companyName)).toEqual(['Overdue Co']);

    const dueToday = await agent.get('/api/applications').query({ followUp: 'today' });
    expect(dueToday.body.data.map((a) => a.companyName)).toEqual(['Today Co']);

    const upcoming = await agent.get('/api/applications').query({ followUp: 'upcoming' });
    expect(upcoming.body.data.map((a) => a.companyName)).toEqual(['Upcoming Co']);
  });
});
