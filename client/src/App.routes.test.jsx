import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import App from './App.jsx';
import authApi from './api/authApi.js';
import applicationApi from './api/applicationApi.js';
import dashboardApi from './api/dashboardApi.js';
import resourceApi from './api/resourceApi.js';

vi.mock('./api/authApi.js', () => ({ default: {
  me: vi.fn(), logout: vi.fn(), logoutAll: vi.fn(), updateProfile: vi.fn(),
  changePassword: vi.fn(), deleteAccount: vi.fn(), forgotPassword: vi.fn(), resetPassword: vi.fn(),
} }));
vi.mock('./api/applicationApi.js', () => ({ default: {
  list: vi.fn(), listAll: vi.fn(), getById: vi.fn(), exportCsv: vi.fn(), update: vi.fn(),
} }));
vi.mock('./api/dashboardApi.js', () => ({ default: {
  getSummary: vi.fn(), getFollowUpCount: vi.fn(),
} }));
vi.mock('./api/resourceApi.js', () => ({ default: { list: vi.fn() } }));

const user = { id: 'u1', name: 'Taylor Example', email: 'taylor@example.com', currency: 'USD', timezone: 'UTC', avatarColor: 'indigo' };
const routeCases = [
  ['/board', 'Pipeline Board'],
  ['/analytics', 'Analytics'],
  ['/calendar', 'Calendar'],
  ['/companies', 'Companies'],
  ['/resources', 'Resumes & Links'],
  ['/profile', 'Profile & Settings'],
];

function renderApp(path = '/dashboard') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider><App /></AuthProvider>
    </MemoryRouter>
  );
}

describe('ApplyFlow routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authApi.me.mockResolvedValue({ data: { user } });
    authApi.updateProfile.mockResolvedValue({ data: { user } });
    authApi.changePassword.mockResolvedValue({ data: { user } });
    applicationApi.list.mockResolvedValue({ items: [], pagination: { page: 1, limit: 8, total: 0, totalPages: 0 } });
    applicationApi.listAll.mockResolvedValue([]);
    applicationApi.exportCsv.mockResolvedValue(new Blob());
    dashboardApi.getSummary.mockResolvedValue({ total: 0, byStatus: [], recentApplications: [], upcomingFollowUps: [], dueTodayFollowUps: [], overdueFollowUps: [], activity: [] });
    dashboardApi.getFollowUpCount.mockResolvedValue({ total: 0 });
    resourceApi.list.mockResolvedValue([]);
  });

  it.each(routeCases)('renders %s on direct entry (hard-refresh route)', async (path, heading) => {
    renderApp(path);
    expect(await screen.findAllByRole('heading', { name: heading }, { timeout: 10_000 })).not.toHaveLength(0);
  });

  it('navigates through all six sidebar tabs without showing the 404 page', async () => {
    const userAction = userEvent.setup();
    renderApp();
    for (const [, heading] of routeCases) {
      await userAction.click(await screen.findByRole('link', { name: heading }));
      expect(await screen.findAllByRole('heading', { name: heading }, { timeout: 10_000 })).not.toHaveLength(0);
      expect(screen.queryByRole('heading', { name: 'Page not found' })).not.toBeInTheDocument();
    }
  });

  it('opens the mobile drawer, closes it after navigation, and keeps the logo on dashboard', async () => {
    const userAction = userEvent.setup();
    renderApp('/companies');
    await screen.findByRole('heading', { name: 'Companies' });
    const sidebar = screen.getByRole('complementary', { name: 'Main navigation' });
    await userAction.click(screen.getByRole('button', { name: 'Open navigation' }));
    expect(sidebar).toHaveClass('is-open');
    await userAction.click(screen.getByRole('link', { name: 'Pipeline Board' }));
    expect(await screen.findAllByRole('heading', { name: 'Pipeline Board' })).not.toHaveLength(0);
    expect(sidebar).not.toHaveClass('is-open');
    await userAction.click(screen.getByRole('link', { name: /Application tracker/ }));
    expect(await screen.findAllByRole('heading', { name: 'Dashboard' })).not.toHaveLength(0);
  });
});
