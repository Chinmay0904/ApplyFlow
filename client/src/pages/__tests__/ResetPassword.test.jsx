import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ResetPassword from '../ResetPassword.jsx';
import authApi from '../../api/authApi.js';

vi.mock('../../api/authApi.js', () => ({ default: { resetPassword: vi.fn() } }));

function renderPage(path = '/reset-password?token=valid-reset-token-12345678901234567890') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes><Route path="/reset-password" element={<ResetPassword />} /></Routes>
    </MemoryRouter>
  );
}

describe('ResetPassword', () => {
  beforeEach(() => vi.clearAllMocks());

  it('submits matching passwords with the token from the URL', async () => {
    authApi.resetPassword.mockResolvedValue({ success: true });
    renderPage();
    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'NewPassword123' } });
    fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'NewPassword123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Reset password' }));
    await waitFor(() => expect(authApi.resetPassword).toHaveBeenCalledWith({
      token: 'valid-reset-token-12345678901234567890',
      password: 'NewPassword123',
      confirmPassword: 'NewPassword123',
    }));
    expect(await screen.findByText(/Password reset successfully/)).toBeInTheDocument();
  });

  it('shows an inline error for a missing token', async () => {
    renderPage('/reset-password');
    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'NewPassword123' } });
    fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'NewPassword123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Reset password' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/missing its token/i);
    expect(authApi.resetPassword).not.toHaveBeenCalled();
  });
});
