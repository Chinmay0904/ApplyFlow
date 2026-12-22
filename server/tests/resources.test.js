import { describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import Resource from '../src/models/Resource.js';
import { api, registerAndLogin } from './helpers.js';

const resumePayload = {
  kind: 'resume',
  label: 'Backend Java Resume',
  url: 'https://drive.google.com/file/d/example/view',
  tag: 'Backend',
};

const linkPayload = {
  kind: 'link',
  label: 'GitHub',
  url: 'https://github.com/example',
  tag: 'GitHub',
};

describe('Resumes & Links resources', () => {
  it('requires authentication for every resource endpoint', async () => {
    const anonymous = api();
    expect((await anonymous.get('/api/resources')).status).toBe(401);
    expect((await anonymous.post('/api/resources').send(resumePayload)).status).toBe(401);
    expect((await anonymous.patch(`/api/resources/${new mongoose.Types.ObjectId()}`).send({ label: 'X' })).status).toBe(401);
    expect((await anonymous.delete(`/api/resources/${new mongoose.Types.ObjectId()}`)).status).toBe(401);
  });

  it('creates, lists and updates resume versions and quick links for the logged-in user', async () => {
    const { agent } = await registerAndLogin();

    const resume = await agent.post('/api/resources').send(resumePayload);
    expect(resume.status).toBe(201);
    expect(resume.body.data).toMatchObject(resumePayload);
    expect(resume.body.data.user).toBeUndefined();
    expect(resume.body.data.__v).toBeUndefined();

    const link = await agent.post('/api/resources').send(linkPayload);
    expect(link.status).toBe(201);

    const list = await agent.get('/api/resources');
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(2);
    expect(list.body.data.map((item) => item.kind).sort()).toEqual(['link', 'resume']);

    const updated = await agent
      .patch(`/api/resources/${resume.body.data._id}`)
      .send({ label: 'Backend Java Resume v2', tag: 'Java Backend' });
    expect(updated.status).toBe(200);
    expect(updated.body.data).toMatchObject({
      label: 'Backend Java Resume v2',
      tag: 'Java Backend',
      kind: 'resume',
    });
  });

  it('validates payloads and rejects bad ids', async () => {
    const { agent } = await registerAndLogin();

    const invalidCases = [
      { kind: 'other', label: 'Bad kind', url: 'https://example.com' },
      { kind: 'resume', label: '', url: 'https://example.com' },
      { kind: 'resume', label: 'No URL', url: '' },
      { kind: 'resume', label: 'Bad URL', url: 'javascript:alert(1)' },
      { kind: 'link', label: 'Bad URL 2', url: 'not-a-url' },
    ];
    for (const body of invalidCases) {
      const response = await agent.post('/api/resources').send(body);
      expect(response.status).toBe(400);
    }

    const emptyPatch = await agent
      .patch(`/api/resources/${new mongoose.Types.ObjectId()}`)
      .send({});
    expect(emptyPatch.status).toBe(400);

    const badId = await agent.delete('/api/resources/not-an-id');
    expect(badId.status).toBe(400);

    const missing = await agent
      .patch(`/api/resources/${new mongoose.Types.ObjectId()}`)
      .send({ label: 'Missing' });
    expect(missing.status).toBe(404);
  });

  it('keeps resources strictly scoped to the owner', async () => {
    const owner = await registerAndLogin();
    const other = await registerAndLogin({
      name: 'Other Student',
      email: 'resources.other@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });

    const created = await owner.agent.post('/api/resources').send(resumePayload);
    expect(created.status).toBe(201);
    const id = created.body.data._id;

    const otherList = await other.agent.get('/api/resources');
    expect(otherList.body.data).toHaveLength(0);

    const otherUpdate = await other.agent.patch(`/api/resources/${id}`).send({ label: 'Hijacked' });
    expect(otherUpdate.status).toBe(404);

    const otherDelete = await other.agent.delete(`/api/resources/${id}`);
    expect(otherDelete.status).toBe(404);

    expect(await Resource.countDocuments({})).toBe(1);
    const deleted = await owner.agent.delete(`/api/resources/${id}`);
    expect(deleted.status).toBe(200);
    expect(await Resource.countDocuments({})).toBe(0);
  });

  it('removes resources when the account is deleted', async () => {
    const { agent } = await registerAndLogin();
    await agent.post('/api/resources').send(resumePayload);
    await agent.post('/api/resources').send(linkPayload);
    expect(await Resource.countDocuments({})).toBe(2);

    const deleted = await agent.delete('/api/auth/account');
    expect(deleted.status).toBe(200);
    expect(await Resource.countDocuments({})).toBe(0);
  });
});
