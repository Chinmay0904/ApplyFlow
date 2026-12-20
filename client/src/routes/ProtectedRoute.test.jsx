import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute, PublicOnlyRoute } from './ProtectedRoute.jsx';
import { useAuth } from '../context/AuthContext.jsx';

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: vi.fn(),
}));

function renderProtected() {
  return render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<div>Protected Dashboard</div>} />
        </Route>
        <Route path="/login" element={<div>Login Page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Route guards', () => {
  it('shows a loading state while the session is checked', () => {
    useAuth.mockReturnValue({ user: null, initializing: true });
    renderProtected();
    expect(screen.getByRole('status')).toHaveTextContent('Checking your session...');
  });

  it('redirects unauthenticated users to the login page', () => {
    useAuth.mockReturnValue({ user: null, initializing: false });
    renderProtected();
    expect(screen.getByText('Login Page')).toBeInTheDocument();
    expect(screen.queryByText('Protected Dashboard')).not.toBeInTheDocument();
  });

  it('renders protected content for logged-in users', () => {
    useAuth.mockReturnValue({
      user: { id: '1', name: 'Test Student', email: 'student@example.com' },
      initializing: false,
    });
    renderProtected();
    expect(screen.getByText('Protected Dashboard')).toBeInTheDocument();
  });

  it('sends logged-in users away from the login page', () => {
    useAuth.mockReturnValue({
      user: { id: '1', name: 'Test Student', email: 'student@example.com' },
      initializing: false,
    });
    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<div>Login Page</div>} />
          </Route>
          <Route path="/dashboard" element={<div>Protected Dashboard</div>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('Protected Dashboard')).toBeInTheDocument();
    expect(screen.queryByText('Login Page')).not.toBeInTheDocument();
  });
});
