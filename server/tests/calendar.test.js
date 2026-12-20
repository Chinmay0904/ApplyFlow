import { describe, expect, it } from 'vitest';
import { api, applicationPayload, registerAndLogin } from './helpers.js';

async function createApp(agent, overrides = {}) {
  return agent.post('/api/applications').send(applicationPayload(overrides));
}

// Undo RFC 5545 line folding so assertions do not depend on line breaks.
const unfold = (text) => text.replace(/\r\n[ \t]/g, '');

describe('Follow-up time and calendar download', () => {
  it('stores a follow-up time with the follow-up date', async () => {
    const { agent } = await registerAndLogin();
    const created = await createApp(agent, {
      followUpDate: '2026-12-25',
      followUpTime: '14:30',
    });

    expect(created.status).toBe(201);
    expect(created.body.data.followUpDate.slice(0, 10)).toBe('2026-12-25');
    expect(created.body.data.followUpTime).toBe('14:30');
  });

  it('defaults followUpTime to null when no time is given', async () => {
    const { agent } = await registerAndLogin();
    const created = await createApp(agent, { followUpDate: '2026-12-25' });
    expect(created.status).toBe(201);
    expect(created.body.data.followUpTime).toBeNull();
  });

  it('rejects an invalid time or a time without a follow-up date', async () => {
    const { agent } = await registerAndLogin();

    const invalidTime = await createApp(agent, {
      followUpDate: '2026-12-25',
      followUpTime: '25:99',
    });
    expect(invalidTime.status).toBe(400);
    expect(invalidTime.body.message).toMatch(/Follow-up time/i);

    const badFormat = await createApp(agent, {
      followUpDate: '2026-12-25',
      followUpTime: '2pm',
    });
    expect(badFormat.status).toBe(400);

    const timeWithoutDate = await createApp(agent, { followUpTime: '14:30' });
    expect(timeWithoutDate.status).toBe(400);
    expect(timeWithoutDate.body.message).toMatch(/follow-up date/i);
  });

  it('clears the time when the follow-up date is cleared and validates time-only updates', async () => {
    const { agent } = await registerAndLogin();
    const created = await createApp(agent, {
      followUpDate: '2026-12-25',
      followUpTime: '09:00',
    });
    const id = created.body.data._id;

    const updateTime = await agent.patch(`/api/applications/${id}`).send({ followUpTime: '16:15' });
    expect(updateTime.status).toBe(200);
    expect(updateTime.body.data.followUpTime).toBe('16:15');

    const clearDate = await agent.patch(`/api/applications/${id}`).send({ followUpDate: null });
    expect(clearDate.status).toBe(200);
    expect(clearDate.body.data.followUpDate).toBeNull();
    expect(clearDate.body.data.followUpTime).toBeNull();

    // Now there is no date, so a time alone is rejected.
    const timeOnly = await agent.patch(`/api/applications/${id}`).send({ followUpTime: '10:00' });
    expect(timeOnly.status).toBe(400);
    expect(timeOnly.body.message).toMatch(/follow-up date/i);

    // A date and a time in the same request work.
    const both = await agent
      .patch(`/api/applications/${id}`)
      .send({ followUpDate: '2026-12-28', followUpTime: '10:00' });
    expect(both.status).toBe(200);
    expect(both.body.data.followUpTime).toBe('10:00');

    // Clearing the date while sending a time is rejected.
    const clearWithTime = await agent
      .patch(`/api/applications/${id}`)
      .send({ followUpDate: null, followUpTime: '10:00' });
    expect(clearWithTime.status).toBe(400);
  });

  it('downloads an .ics file with a one-hour timed interview event', async () => {
    const { agent } = await registerAndLogin();
    const created = await createApp(agent, {
      companyName: 'Frigga Cloud Labs',
      jobRole: 'Software Developer Intern',
      status: 'Interview',
      location: 'Pune, India',
      workMode: 'Hybrid',
      sourceUrl: 'https://friggacloud.com/careers',
      followUpDate: '2026-12-25',
      followUpTime: '14:30',
      notes: 'Round 1 with the engineering team',
    });

    const response = await agent.get(`/api/applications/${created.body.data._id}/calendar`);
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/text\/calendar/);
    expect(response.headers['content-disposition']).toBe(
      'attachment; filename="applyflow-frigga-cloud-labs.ics"'
    );

    const body = unfold(response.text);
    expect(body).toContain('BEGIN:VCALENDAR');
    expect(body).toContain('VERSION:2.0');
    expect(body).toContain('BEGIN:VEVENT');
    expect(body).toContain('DTSTART:20261225T143000');
    expect(body).toContain('DTEND:20261225T153000');
    expect(body).toContain('SUMMARY:Interview: Frigga Cloud Labs (Software Developer Intern)');
    expect(body).toContain('LOCATION:Pune\\, India\\, Hybrid');
    expect(body).toContain('URL:https://friggacloud.com/careers');
    expect(body).toContain('Notes:\\nRound 1 with the engineering team');
    expect(body).toContain(`UID:applyflow-${created.body.data._id}-20261225T1430@applyflow.app`);
    expect(body).toContain('TRIGGER:-PT30M');
    expect(body).toContain('END:VCALENDAR');
    expect(body.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  it('builds an all-day event when no follow-up time is set', async () => {
    const { agent } = await registerAndLogin();
    const created = await createApp(agent, {
      companyName: 'Acme Corp',
      jobRole: 'Frontend Intern',
      status: 'Applied',
      followUpDate: '2026-12-25',
    });

    const response = await agent.get(`/api/applications/${created.body.data._id}/calendar`);
    expect(response.status).toBe(200);
    const body = unfold(response.text);
    expect(body).toContain('DTSTART;VALUE=DATE:20261225');
    expect(body).toContain('DTEND;VALUE=DATE:20261226');
    expect(body).toContain('SUMMARY:Follow-up: Acme Corp (Frontend Intern)');
    expect(body).not.toContain('TRIGGER');
  });

  it('adds one hour across midnight without changing the wrong day', async () => {
    const { agent } = await registerAndLogin();
    const created = await createApp(agent, {
      followUpDate: '2026-12-25',
      followUpTime: '23:30',
    });

    const response = await agent.get(`/api/applications/${created.body.data._id}/calendar`);
    expect(response.status).toBe(200);
    expect(unfold(response.text)).toContain('DTEND:20261226T003000');
  });

  it('escapes commas, semicolons and quotes in calendar text', async () => {
    const { agent } = await registerAndLogin();
    const created = await createApp(agent, {
      companyName: 'Acme, Inc.; "Labs"',
      jobRole: 'Developer',
      followUpDate: '2026-12-25',
      followUpTime: '10:00',
    });

    const response = await agent.get(`/api/applications/${created.body.data._id}/calendar`);
    expect(response.status).toBe(200);
    expect(unfold(response.text)).toContain('SUMMARY:Follow-up: Acme\\, Inc.\\; "Labs" (Developer)');
  });

  it('refuses a calendar download when there is no follow-up date, for missing apps and for other users', async () => {
    const first = await registerAndLogin();
    const noDate = await createApp(first.agent, { companyName: 'No Date Co' });
    const noDateResponse = await first.agent.get(
      `/api/applications/${noDate.body.data._id}/calendar`
    );
    expect(noDateResponse.status).toBe(400);
    expect(noDateResponse.body.message).toMatch(/follow-up date/i);

    const withDate = await createApp(first.agent, { followUpDate: '2026-12-25' });
    const id = withDate.body.data._id;

    const second = await registerAndLogin({
      name: 'Second User',
      email: 'second@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    const otherUser = await second.agent.get(`/api/applications/${id}/calendar`);
    expect(otherUser.status).toBe(404);

    const invalidId = await first.agent.get('/api/applications/not-an-id/calendar');
    expect(invalidId.status).toBe(400);
  });

  it('requires login for the calendar route', async () => {
    const response = await api().get('/api/applications/000000000000000000000000/calendar');
    expect(response.status).toBe(401);
  });
});
