import { describe, expect, it } from 'vitest';
import Application from '../src/models/Application.js';
import { parseCsv } from '../src/utils/csv.js';
import { api, applicationPayload, registerAndLogin } from './helpers.js';

async function createApp(agent, overrides = {}) {
  const response = await agent.post('/api/applications').send(applicationPayload(overrides));
  expect(response.status).toBe(201);
  return response.body.data;
}

const HEADER =
  'companyName,jobRole,jobType,workMode,applicationDate,status,followUpDate,followUpTime';

function buildCsv(lines) {
  return [HEADER, ...lines].join('\n');
}

describe('CSV export', () => {
  it('exports only the logged-in user\u2019s applications with a CSV header and attachment headers', async () => {
    const first = await registerAndLogin();
    await createApp(first.agent, {
      companyName: 'Frigga Cloud Labs',
      jobRole: 'Software Developer Intern',
      notes: 'Referred by "senior", round 1\nnext line',
      followUpDate: '2026-12-25',
      followUpTime: '14:30',
    });
    await createApp(first.agent, { companyName: 'Acme Corp', status: 'Rejected' });

    const second = await registerAndLogin({
      name: 'Second User',
      email: 'second@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    await createApp(second.agent, { companyName: 'Other User Co' });

    const response = await first.agent.get('/api/applications/export');
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/text\/csv/);
    expect(response.headers['content-disposition']).toMatch(
      /^attachment; filename="applyflow-applications-\d{4}-\d{2}-\d{2}\.csv"$/
    );

    // Response text may include the UTF-8 BOM.
    const rows = parseCsv(response.text);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toContain('companyName');
    expect(rows[0]).toContain('followUpTime');
    expect(rows[0]).toContain('jobDescription');

    const header = rows[0];
    const dataRows = rows.slice(1).map((cells) =>
      Object.fromEntries(header.map((name, index) => [name, cells[index]]))
    );
    expect(dataRows.map((row) => row.companyName).sort()).toEqual(['Acme Corp', 'Frigga Cloud Labs']);
    expect(dataRows.some((row) => row.companyName === 'Other User Co')).toBe(false);

    const frigga = dataRows.find((row) => row.companyName === 'Frigga Cloud Labs');
    expect(frigga.applicationDate).toBe('2026-12-01');
    expect(frigga.followUpDate).toBe('2026-12-25');
    expect(frigga.followUpTime).toBe('14:30');
    expect(frigga.notes).toBe('Referred by "senior", round 1\nnext line');
  });

  it('returns a header-only file when the user has no applications', async () => {
    const { agent } = await registerAndLogin();
    const response = await agent.get('/api/applications/export');
    expect(response.status).toBe(200);
    const rows = parseCsv(response.text);
    expect(rows).toHaveLength(1);
    expect(rows[0][0]).toBe('companyName');
  });

  it('requires login', async () => {
    const response = await api().get('/api/applications/export');
    expect(response.status).toBe(401);
  });
});

describe('CSV import', () => {
  it('imports valid rows and reports skipped rows with spreadsheet row numbers', async () => {
    const { agent, user } = await registerAndLogin();
    const csv = buildCsv([
      'Frigga Cloud Labs,Software Developer Intern,Internship,Remote,2026-12-01,Applied,2026-12-25,14:30',
      'Bad Status Co,Developer,Internship,Remote,2026-12-01,Hired,,',
      ',Missing Company,Internship,Remote,2026-12-01,Applied,,',
      'Acme Corp,Frontend Intern,Internship,Hybrid,2026-12-02,,,',
    ]);

    const response = await agent.post('/api/applications/import').send({ csv });
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Imported 2 of 4 applications');
    expect(response.body.data).toMatchObject({ totalRows: 4, imported: 2, skipped: 2 });
    expect(response.body.data.errors).toHaveLength(2);
    expect(response.body.data.errors[0].row).toBe(3);
    expect(response.body.data.errors[0].message).toMatch(/Status must be one of/i);
    expect(response.body.data.errors[1].row).toBe(4);
    expect(response.body.data.errors[1].message).toMatch(/Company name/i);

    const saved = await Application.find({ user: user.id }).sort({ companyName: 1 }).lean();
    expect(saved).toHaveLength(2);
    expect(saved[0].companyName).toBe('Acme Corp');
    expect(saved[0].followUpDate).toBeNull();
    expect(saved[0].followUpTime).toBeNull();
    expect(saved[1].companyName).toBe('Frigga Cloud Labs');
    expect(saved[1].followUpDate.toISOString().slice(0, 10)).toBe('2026-12-25');
    expect(saved[1].followUpTime).toBe('14:30');
  });

  it('handles quoted cells with commas, quotes, newlines and a UTF-8 BOM', async () => {
    const { agent, user } = await registerAndLogin();
    const csv =
      '\uFEFFcompanyName,jobRole,jobType,workMode,applicationDate,notes\r\n' +
      '"Acme, ""Labs""",Developer,Internship,Remote,2026-12-01,"Line one\nLine two, with comma"\r\n';

    const response = await agent.post('/api/applications/import').send({ csv });
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ imported: 1, skipped: 0 });

    const saved = await Application.findOne({ user: user.id }).lean();
    expect(saved.companyName).toBe('Acme, "Labs"');
    expect(saved.notes).toBe('Line one\nLine two, with comma');
  });

  it('keeps imported rows private to the importing user', async () => {
    const first = await registerAndLogin();
    await first.agent.post('/api/applications/import').send({
      csv: buildCsv(['First Co,Dev,Internship,Remote,2026-12-01,Applied,,']),
    });

    const second = await registerAndLogin({
      name: 'Second User',
      email: 'second@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    const secondResponse = await second.agent.post('/api/applications/import').send({
      csv: buildCsv(['Second Co,Dev,Internship,Remote,2026-12-01,Applied,,']),
    });
    expect(secondResponse.status).toBe(200);
    expect(secondResponse.body.data.imported).toBe(1);

    const secondList = await second.agent.get('/api/applications');
    expect(secondList.body.data).toHaveLength(1);
    expect(secondList.body.data[0].companyName).toBe('Second Co');

    const firstList = await first.agent.get('/api/applications');
    expect(firstList.body.data).toHaveLength(1);
    expect(firstList.body.data[0].companyName).toBe('First Co');
  });

  it('round-trips export -> import into a new account', async () => {
    const first = await registerAndLogin();
    await createApp(first.agent, {
      companyName: 'Round Trip Co',
      status: 'Interview',
      followUpDate: '2026-12-25',
      followUpTime: '09:45',
      notes: 'Comma, "quotes" and\nnew line',
    });
    const exported = await first.agent.get('/api/applications/export');

    const second = await registerAndLogin({
      name: 'Second User',
      email: 'second@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    const imported = await second.agent
      .post('/api/applications/import')
      .send({ csv: exported.text });
    expect(imported.status).toBe(200);
    expect(imported.body.data).toMatchObject({ totalRows: 1, imported: 1, skipped: 0 });

    const list = await second.agent.get('/api/applications');
    expect(list.body.data[0]).toMatchObject({
      companyName: 'Round Trip Co',
      jobRole: 'Software Developer Intern',
      jobType: 'Internship',
      workMode: 'Remote',
      location: 'Pune, India',
      status: 'Interview',
      notes: 'Comma, "quotes" and\nnew line',
      followUpTime: '09:45',
    });
    expect(list.body.data[0].followUpDate.slice(0, 10)).toBe('2026-12-25');
    expect(list.body.data[0].applicationDate.slice(0, 10)).toBe('2026-12-01');
  });

  it('rejects empty files, missing required columns and header-only files', async () => {
    const { agent } = await registerAndLogin();

    const empty = await agent.post('/api/applications/import').send({ csv: '' });
    expect(empty.status).toBe(400);

    const missingBody = await agent.post('/api/applications/import').send({});
    expect(missingBody.status).toBe(400);

    const noData = await agent.post('/api/applications/import').send({ csv: HEADER });
    expect(noData.status).toBe(400);
    expect(noData.body.message).toMatch(/no data rows/i);

    const missingColumns = await agent
      .post('/api/applications/import')
      .send({ csv: 'companyName,jobRole\nAcme,Developer\n' });
    expect(missingColumns.status).toBe(400);
    expect(missingColumns.body.message).toMatch(/missing required columns/i);
    expect(missingColumns.body.message).toMatch(/jobType/);
  });

  it('rejects a row with a time but no follow-up date', async () => {
    const { agent, user } = await registerAndLogin();
    const csv = buildCsv(['Time Co,Dev,Internship,Remote,2026-12-01,Applied,,10:00']);
    const response = await agent.post('/api/applications/import').send({ csv });
    expect(response.status).toBe(200);
    expect(response.body.data.imported).toBe(0);
    expect(response.body.data.errors[0].message).toMatch(/follow-up date/i);
    expect(await Application.countDocuments({ user: user.id })).toBe(0);
  });

  it('requires login', async () => {
    const response = await api()
      .post('/api/applications/import')
      .send({ csv: buildCsv(['Acme,Dev,Internship,Remote,2026-12-01,Applied,,']) });
    expect(response.status).toBe(401);
  });
});

describe('CSV parser', () => {
  it('parses quoted fields, escaped quotes and mixed line endings', () => {
    const rows = parseCsv('a,b\r\n"x, y","say ""hi"""\n"multi\nline",z\r\n\r\n');
    expect(rows).toEqual([
      ['a', 'b'],
      ['x, y', 'say "hi"'],
      ['multi\nline', 'z'],
    ]);
  });

  it('throws a clear error for an unclosed quoted value', () => {
    expect(() => parseCsv('a,b\n"unclosed,value\n')).toThrow(/unclosed quoted value/i);
  });
});
