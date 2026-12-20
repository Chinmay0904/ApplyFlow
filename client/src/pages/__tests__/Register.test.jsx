import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Register from '../Register.jsx';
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

function renderRegister() {
  return render(
    <MemoryRouter initialEntries={['/register']}>
      <AuthProvider>
        <Routes>
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<div>Dashboard Page</div>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Register page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authApi.me.mockRejectedValue(new Error('Not authenticated'));
  });

  it('validates required fields, short passwords and mismatched passwords', async () => {
    const user = userEvent.setup();
    renderRegister();

    await user.click(await screen.findByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Name is required')).toBeInTheDocument();
    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(screen.getByText('Please confirm your password')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Full name'), 'Chinmay');
    await user.type(screen.getByLabelText('Email'), 'chinmay@example.com');
    await user.type(screen.getByLabelText('Password'), 'short');
    await user.type(screen.getByLabelText('Confirm password'), 'different');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Password must be at least 8 characters')).toBeInTheDocument();
    expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('registers a user and redirects to the dashboard', async () => {
    const user = userEvent.setup();
    authApi.register.mockResolvedValue({
      success: true,
      message: 'Account created successfully',
      data: { user: { id: '1', name: 'Chinmay', email: 'chinmay@example.com' } },
    });

    renderRegister();

    await user.type(await screen.findByLabelText('Full name'), 'Chinmay');
    await user.type(screen.getByLabelText('Email'), 'chinmay@example.com');
    await user.type(screen.getByLabelText('Password'), 'Password123');
    await user.type(screen.getByLabelText('Confirm password'), 'Password123');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => {
      expect(authApi.register).toHaveBeenCalledWith({
        name: 'Chinmay',
        email: 'chinmay@example.com',
        password: 'Password123',
        confirmPassword: 'Password123',
      });
    });
    expect(await screen.findByText('Dashboard Page')).toBeInTheDocument();
  });

  it('shows the backend error for duplicate emails', async () => {
    const user = userEvent.setup();
    authApi.register.mockRejectedValue(new Error('An account with this email already exists'));

    renderRegister();

    await user.type(await screen.findByLabelText('Full name'), 'Chinmay');
    await user.type(screen.getByLabelText('Email'), 'student@example.com');
    await user.type(screen.getByLabelText('Password'), 'Password123');
    await user.type(screen.getByLabelText('Confirm password'), 'Password123');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByText('An account with this email already exists')
    ).toBeInTheDocument();
  });
});
