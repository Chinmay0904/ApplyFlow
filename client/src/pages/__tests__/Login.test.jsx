import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Login from '../Login.jsx';
import { AuthProvider } from '../../context/AuthContext.jsx';
import authApi from '../../api/authApi.js';

vi.mock('../../api/authApi.js', () => ({
  default: {
    me: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  },
}));

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<div>Dashboard Page</div>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Login page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authApi.me.mockRejectedValue(new Error('Not authenticated'));
  });

  it('shows validation errors for an empty submit and does not call the API', async () => {
    const user = userEvent.setup();
    renderLogin();

    const submit = await screen.findByRole('button', { name: 'Log in' });
    await user.click(submit);

    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(authApi.login).not.toHaveBeenCalled();
  });

  it('shows a validation error for an invalid email', async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.type(await screen.findByLabelText('Email'), 'not-an-email');
    await user.type(screen.getByLabelText('Password'), 'Password123');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Please provide a valid email address')).toBeInTheDocument();
    expect(authApi.login).not.toHaveBeenCalled();
  });

  it('logs in, navigates to the dashboard and sends trimmed credentials', async () => {
    const user = userEvent.setup();
    authApi.login.mockResolvedValue({
      success: true,
      message: 'Logged in successfully',
      data: { user: { id: '1', name: 'Test Student', email: 'student@example.com' } },
    });

    renderLogin();

    await user.type(await screen.findByLabelText('Email'), ' student@example.com ');
    await user.type(screen.getByLabelText('Password'), 'Password123');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    await waitFor(() => {
      expect(authApi.login).toHaveBeenCalledWith({
        email: 'student@example.com',
        password: 'Password123',
      });
    });
    expect(await screen.findByText('Dashboard Page')).toBeInTheDocument();
  });

  it('shows the backend error message when login fails', async () => {
    const user = userEvent.setup();
    authApi.login.mockRejectedValue(new Error('Invalid email or password'));

    renderLogin();

    await user.type(await screen.findByLabelText('Email'), 'student@example.com');
    await user.type(screen.getByLabelText('Password'), 'WrongPassword');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
    expect(screen.queryByText('Dashboard Page')).not.toBeInTheDocument();
  });
});
