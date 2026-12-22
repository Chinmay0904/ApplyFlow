import { test, expect } from '@playwright/test';

function datePlusDays(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function slugify(text) {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'application'
  );
}

async function readStream(stream) {
  let text = '';
  for await (const chunk of stream) text += chunk.toString('utf8');
  return text;
}

test('register, add, edit, follow-up, calendar, CSV and delete', async ({ page, playwright }) => {
  const stamp = Date.now();
  const email = `e2e.${stamp}@example.com`;
  const password = 'Password123';
  const company = `E2E Labs ${stamp}`;
  const role = 'Software Developer Intern';
  const followUpDate = datePlusDays(5);
  const importedCompany = `Imported Co ${stamp}`;

  // 1. Register a new account.
  await page.goto('/register');
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
  await page.getByLabel('Full name').fill('E2E Student');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.locator('#confirmPassword').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('heading', { name: 'Welcome back, E2E' })).toBeVisible();
  await expect(page.getByText('No applications yet')).toBeVisible();

  // 2. Add an application with a follow-up date and time.
  await page.locator('.topbar-add').click();
  await expect(page).toHaveURL(/\/applications\/new$/);

  const timeInput = page.getByLabel(/Follow-up time/i);
  await expect(timeInput).toBeDisabled();

  await page.getByLabel(/Company name/i).fill(company);
  await page.getByLabel(/Job role/i).fill(role);
  await page.getByLabel(/Location/i).fill('Pune, India');
  await page.getByLabel(/Follow-up date/i).fill(followUpDate);
  await expect(timeInput).toBeEnabled();
  await timeInput.fill('14:30');
  await page.getByLabel(/Personal notes/i).fill('First round scheduled');
  await page.getByRole('button', { name: 'Add Application' }).click();

  await expect(page).toHaveURL(/\/applications\/[a-f0-9]{24}$/);
  await expect(page.getByRole('heading', { name: company })).toBeVisible();
  await expect(page.getByText('Application created successfully')).toBeVisible();
  await expect(page.getByText(/at 2:30 PM/, { exact: false })).toBeVisible();

  // 3. Edit the application: status -> Interview, new notes, same time.
  await page.getByRole('link', { name: 'Edit' }).click();
  await expect(page).toHaveURL(/\/applications\/[a-f0-9]{24}\/edit$/);
  await expect(page.getByLabel(/Follow-up time/i)).toHaveValue('14:30');
  await page.getByLabel(/Status/i).selectOption('Interview');
  await page.getByLabel(/Personal notes/i).fill('First round scheduled with the team');
  await page.getByRole('button', { name: 'Save Changes' }).click();

  await expect(page.getByText('Application updated successfully')).toBeVisible();
  await expect(page.getByText('Interview', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('First round scheduled with the team')).toBeVisible();

  // 4. The dashboard shows real counts for this account.
  await page.getByRole('link', { name: 'Dashboard' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.locator('.stat-card', { hasText: 'Total Applications' })).toContainText('1');
  await expect(page.locator('.stat-card', { hasText: 'Interviews' })).toContainText('1');
  await expect(page.getByText('No applications yet')).toHaveCount(0);

  // 5. The follow-up appears on the follow-ups page with its time.
  await page.getByRole('link', { name: 'Follow-ups' }).click();
  await expect(page).toHaveURL(/\/follow-ups$/);
  const upcomingSection = page.locator('section', {
    has: page.getByRole('heading', { name: 'Upcoming follow-ups' }),
  });
  await expect(upcomingSection).toContainText(company);
  await expect(upcomingSection).toContainText('at 2:30 PM');

  // 6. Open the application and download the .ics calendar file.
  await upcomingSection.getByRole('link', { name: new RegExp(company) }).click();
  await expect(page).toHaveURL(/\/applications\/[a-f0-9]{24}$/);

  const icsDownloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /Add to calendar/i }).click();
  const icsDownload = await icsDownloadPromise;
  expect(icsDownload.suggestedFilename()).toBe(`applyflow-${slugify(company)}.ics`);
  const ics = await readStream(await icsDownload.createReadStream());
  expect(ics).toContain('BEGIN:VCALENDAR');
  expect(ics).toContain(`SUMMARY:Interview: ${company} (${role})`);
  // The browser timezone is UTC in this test, so the 2:30 PM follow-up becomes a UTC event.
  expect(ics).toMatch(/DTSTART:\d{8}T143000Z/);
  expect(ics).toMatch(/DTEND:\d{8}T153000Z/);
  expect(ics).toContain('END:VCALENDAR');

  // 6b. New sidebar pages: board move, analytics, calendar, companies and resources.
  await page.getByRole('link', { name: 'Pipeline Board' }).click();
  await expect(page).toHaveURL(/\/board$/);
  await page.getByLabel(`Move ${role} to status`).selectOption('Offer');
  await expect(page.locator('.board-column', { hasText: 'Offer' })).toContainText(company);
  await page.getByLabel(`Move ${role} to status`).selectOption('Interview');
  await expect(page.locator('.board-column', { hasText: 'Interview' })).toContainText(company);

  await page.getByRole('link', { name: 'Analytics' }).click();
  await expect(page).toHaveURL(/\/analytics$/);
  await expect(page.getByText('Response Rate', { exact: true })).toBeVisible();
  await expect(page.locator('.chart-card').first()).toBeVisible();

  await page.getByRole('link', { name: 'Calendar' }).click();
  await expect(page).toHaveURL(/\/calendar$/);
  await expect(page.getByRole('heading', { name: 'Upcoming agenda' })).toBeVisible();
  await expect(page.getByText(company).first()).toBeVisible();

  await page.getByRole('link', { name: 'Companies' }).click();
  await expect(page).toHaveURL(/\/companies$/);
  await expect(page.getByRole('heading', { name: company })).toBeVisible();

  await page.getByRole('link', { name: 'Resumes & Links' }).click();
  await expect(page).toHaveURL(/\/resources$/);
  await page.getByRole('button', { name: 'Add Link' }).click();
  await page.getByLabel('Link name').fill('GitHub');
  await page.getByLabel('Link type').selectOption('GitHub');
  await page.getByLabel('Profile URL').fill('https://github.com/e2e-student');
  await page.getByRole('button', { name: 'Save link' }).click();
  await expect(page.getByText('Link saved.')).toBeVisible();
  await expect(page.getByText('https://github.com/e2e-student')).toBeVisible();
  await page.getByRole('button', { name: 'Delete GitHub' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByText('Link saved.')).not.toBeVisible();

  // 7. Export all applications as CSV from the list page.
  await page.getByRole('link', { name: 'My Applications' }).click();
  await expect(page.getByText(company)).toBeVisible();

  const csvDownloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export CSV' }).click();
  const csvDownload = await csvDownloadPromise;
  expect(csvDownload.suggestedFilename()).toMatch(/^applyflow-applications-\d{4}-\d{2}-\d{2}\.csv$/);
  const csv = await readStream(await csvDownload.createReadStream());
  expect(csv).toContain(company);
  expect(csv).toContain('14:30');
  expect(csv).toContain('Interview');

  // 8. Import a CSV with one valid row and one invalid row.
  const importCsv = [
    'companyName,jobRole,jobType,workMode,applicationDate,status,notes',
    `${importedCompany},Backend Intern,Internship,Remote,2026-12-01,Applied,Imported row`,
    'Invalid Co,Developer,Internship,Remote,2026-12-01,Hired,',
  ].join('\n');
  await page.getByLabel('Import applications from CSV file').setInputFiles({
    name: 'import.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(importCsv, 'utf8'),
  });

  await expect(page.getByText(/Imported 1 of 2 applications/)).toBeVisible();
  await expect(page.getByText(/Row 3: Status must be one of/)).toBeVisible();
  await expect(page.getByText(importedCompany)).toBeVisible();

  // 9. Delete the imported application, then the main application.
  await page.getByRole('button', { name: `Delete ${importedCompany}` }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Delete application' }).click();
  await expect(page.getByText('Application deleted successfully')).toBeVisible();
  await expect(page.getByText(importedCompany)).toHaveCount(0);

  await page.getByRole('button', { name: `Delete ${company}` }).click();
  await page.getByRole('button', { name: 'Delete application' }).click();
  await expect(page.getByText('Application deleted successfully')).toBeVisible();
  await expect(page.getByText('No applications yet')).toBeVisible();

  // 10. Sign out everywhere (profile security section) ends the session, including the saved cookie.
  const cookies = await page.context().cookies();
  const tokenCookie = cookies.find((cookie) => cookie.name === 'token');
  expect(tokenCookie).toBeTruthy();

  await page.goto('/profile');
  await expect(page.getByRole('heading', { name: 'Profile & Settings' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Sign out everywhere' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Sign out everywhere' }).click();
  await expect(page).toHaveURL(/\/login$/);

  const api = await playwright.request.newContext();
  const oldSession = await api.get('http://127.0.0.1:5001/api/auth/me', {
    headers: { Cookie: `token=${tokenCookie.value}` },
  });
  expect(oldSession.status()).toBe(401);
  await api.dispose();
});

test('new workspace tabs refresh and navigate without overflow', async ({ page }) => {
  const email = `routes.${Date.now()}@example.com`;
  await page.goto('/register');
  await page.getByLabel('Full name').fill('Route Check');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('Password123');
  await page.locator('#confirmPassword').fill('Password123');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  const routes = [
    ['/board', 'Pipeline Board'], ['/analytics', 'Analytics'], ['/calendar', 'Calendar'],
    ['/companies', 'Companies'], ['/resources', 'Resumes & Links'], ['/profile', 'Profile & Settings'],
  ];
  const assertNoOverflow = async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  };

  await page.setViewportSize({ width: 1440, height: 900 });
  for (const [path, heading] of routes) {
    await page.goto(path);
    await page.reload();
    await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible();
    await assertNoOverflow();
    await page.locator('.sidebar').getByRole('link', { name: heading }).click();
  }
  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
  await page.getByRole('button', { name: 'Expand sidebar' }).click();

  await page.setViewportSize({ width: 390, height: 844 });
  for (const [path, heading] of routes) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible();
    await assertNoOverflow();
    await page.getByRole('button', { name: 'Open navigation' }).click();
    await expect(page.locator('.sidebar')).toHaveClass(/is-open/);
    await page.locator('.sidebar').getByRole('link', { name: heading }).click();
    await expect(page.locator('.sidebar')).not.toHaveClass(/is-open/);
  }
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.locator('.sidebar-logo-link').click();
  await expect(page).toHaveURL(/\/dashboard$/);
});
