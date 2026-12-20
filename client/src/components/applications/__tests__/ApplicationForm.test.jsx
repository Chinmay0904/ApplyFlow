import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import ApplicationForm from '../ApplicationForm.jsx';
import { validateApplicationForm } from '../../../utils/validation.js';

function renderForm(props = {}) {
  return render(
    <MemoryRouter>
      <ApplicationForm onSubmit={vi.fn()} {...props} />
    </MemoryRouter>
  );
}

describe('ApplicationForm', () => {
  it('shows required field errors for an empty submission', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderForm({ onSubmit });

    await user.clear(screen.getByLabelText(/Application date/i));
    await user.click(screen.getByRole('button', { name: 'Save Application' }));

    expect(await screen.findByText('Company name is required')).toBeInTheDocument();
    expect(screen.getByText('Job role is required')).toBeInTheDocument();
    expect(screen.getByText('Application date is required')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('validates the source URL and follow-up date', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderForm({ onSubmit });

    await user.type(screen.getByLabelText(/Company name/i), 'Frigga Cloud Labs');
    await user.type(screen.getByLabelText(/Job role/i), 'Software Developer Intern');
    await user.type(screen.getByLabelText(/Application source URL/i), 'not-a-valid-url');

    // jsdom date inputs do not allow typing invalid text, so test the validator directly.
    expect(validateApplicationForm({ followUpDate: '2026-13-45' })).toHaveProperty(
      'followUpDate',
      'Follow-up date must be a valid date (YYYY-MM-DD)'
    );
    expect(validateApplicationForm({ applicationDate: '2026-02-30' })).toHaveProperty(
      'applicationDate'
    );

    await user.click(screen.getByRole('button', { name: 'Save Application' }));

    expect(
      await screen.findByText('Source URL must be a valid http:// or https:// link')
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits a valid application payload', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    renderForm({ onSubmit });

    await user.type(screen.getByLabelText(/Company name/i), 'Frigga Cloud Labs');
    await user.type(screen.getByLabelText(/Job role/i), 'Software Developer Intern');
    await user.type(screen.getByLabelText(/Location/i), 'Pune, India');
    await user.type(screen.getByLabelText(/Salary or stipend/i), '25,000 per month');
    await user.type(screen.getByLabelText(/Application source URL/i), 'https://friggacloud.com/careers');
    await user.type(screen.getByLabelText(/Personal notes/i), 'Referred by senior');

    await user.click(screen.getByRole('button', { name: 'Save Application' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    const payload = onSubmit.mock.calls[0][0];
    expect(payload).toMatchObject({
      companyName: 'Frigga Cloud Labs',
      jobRole: 'Software Developer Intern',
      jobType: 'Internship',
      workMode: 'Remote',
      location: 'Pune, India',
      salary: '25,000 per month',
      status: 'Applied',
      followUpDate: null,
      sourceUrl: 'https://friggacloud.com/careers',
      notes: 'Referred by senior',
    });
    expect(payload.applicationDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('enables the follow-up time only after a date is set and submits both', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    renderForm({ onSubmit });

    const dateInput = screen.getByLabelText(/Follow-up date/i);
    const timeInput = screen.getByLabelText(/Follow-up time/i);
    expect(timeInput).toBeDisabled();

    await user.type(screen.getByLabelText(/Company name/i), 'Frigga Cloud Labs');
    await user.type(screen.getByLabelText(/Job role/i), 'Software Developer Intern');

    fireEvent.change(dateInput, { target: { value: '2026-12-25' } });
    expect(timeInput).toBeEnabled();
    fireEvent.change(timeInput, { target: { value: '14:30' } });

    await user.click(screen.getByRole('button', { name: 'Save Application' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      followUpDate: '2026-12-25',
      followUpTime: '14:30',
    });
  });

  it('clears the follow-up time when the date is cleared', () => {
    renderForm({ initialValues: { followUpDate: '2026-12-25', followUpTime: '14:30' } });

    const dateInput = screen.getByLabelText(/Follow-up date/i);
    const timeInput = screen.getByLabelText(/Follow-up time/i);
    expect(timeInput).toHaveValue('14:30');

    fireEvent.change(dateInput, { target: { value: '' } });
    expect(timeInput).toBeDisabled();
    expect(timeInput).toHaveValue('');
  });

  it('validates that a follow-up time needs a date and has a valid format', () => {
    expect(validateApplicationForm({ followUpTime: '14:30' })).toHaveProperty(
      'followUpTime',
      'Add a follow-up date before adding a follow-up time'
    );
    expect(
      validateApplicationForm({ followUpDate: '2026-12-25', followUpTime: '25:00' })
    ).toHaveProperty('followUpTime', 'Follow-up time must be a valid time (HH:mm)');
    expect(
      validateApplicationForm({ followUpDate: '2026-12-25', followUpTime: '14:30' })
    ).not.toHaveProperty('followUpTime');
  });

  it('shows submission state and backend validation errors', async () => {
    const user = userEvent.setup();
    let rejectSubmit;
    const onSubmit = vi.fn(
      () =>
        new Promise((_resolve, reject) => {
          rejectSubmit = reject;
        })
    );
    renderForm({ onSubmit });

    await user.type(screen.getByLabelText(/Company name/i), 'Frigga Cloud Labs');
    await user.type(screen.getByLabelText(/Job role/i), 'Software Developer Intern');
    await user.click(screen.getByRole('button', { name: 'Save Application' }));

    expect(await screen.findByRole('button', { name: 'Saving...' })).toBeDisabled();

    const error = new Error('Status must be one of: Wishlist, Applied');
    error.fieldErrors = [{ field: 'status', message: 'Status must be one of: Wishlist, Applied' }];
    rejectSubmit(error);

    const alerts = await screen.findAllByRole('alert');
    expect(alerts.some((element) => element.textContent.includes('Status must be one of'))).toBe(true);
    expect(await screen.findByRole('button', { name: 'Save Application' })).toBeEnabled();
  });
});
