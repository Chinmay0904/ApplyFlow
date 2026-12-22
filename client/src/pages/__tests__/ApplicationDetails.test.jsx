import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ApplicationDetails from '../ApplicationDetails.jsx';
import applicationApi from '../../api/applicationApi.js';
import { saveBlob } from '../../utils/download.js';

vi.mock('../../api/applicationApi.js', () => ({
  default: {
    getById: vi.fn(),
    remove: vi.fn(),
    downloadCalendar: vi.fn(),
  },
}));

vi.mock('../../utils/download.js', () => ({ saveBlob: vi.fn() }));

vi.mock('../../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    user: { name: 'Test User', currency: 'INR', timezone: 'Asia/Kolkata' },
  }),
}));

const baseApplication = {
  _id: '65f000000000000000000001',
  companyName: 'Frigga Cloud Labs',
  jobRole: 'Software Developer Intern',
  jobType: 'Internship',
  workMode: 'Hybrid',
  location: 'Pune, India',
  applicationDate: '2026-12-01T00:00:00.000Z',
  status: 'Interview',
  followUpDate: '2026-12-25T00:00:00.000Z',
  followUpTime: '14:30',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

function renderDetails() {
  return render(
    <MemoryRouter initialEntries={['/applications/65f000000000000000000001']}>
      <Routes>
        <Route path="/applications/:id" element={<ApplicationDetails />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('ApplicationDetails follow-up time and calendar download', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows the follow-up time and downloads an .ics file', async () => {
    const user = userEvent.setup();
    applicationApi.getById.mockResolvedValue(baseApplication);
    applicationApi.downloadCalendar.mockResolvedValue(
      new Blob(['BEGIN:VCALENDAR'], { type: 'text/calendar' })
    );

    renderDetails();

    expect(
      await screen.findByText(/Dec 25, 2026 at 2:30 PM/, { selector: 'span.followup-text' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Add to calendar/i }));

    await waitFor(() =>
      expect(applicationApi.downloadCalendar).toHaveBeenCalledWith(
        baseApplication._id,
        'Asia/Kolkata'
      )
    );
    expect(saveBlob).toHaveBeenCalledWith(expect.any(Blob), 'applyflow-frigga-cloud-labs.ics');
  });

  it('hides the calendar button when there is no follow-up date', async () => {
    applicationApi.getById.mockResolvedValue({
      ...baseApplication,
      followUpDate: null,
      followUpTime: null,
    });

    renderDetails();

    expect(await screen.findByText('Not set')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Add to calendar/i })).not.toBeInTheDocument();
  });

  it('shows an error when the calendar download fails', async () => {
    const user = userEvent.setup();
    applicationApi.getById.mockResolvedValue(baseApplication);
    applicationApi.downloadCalendar.mockRejectedValue(
      new Error('Could not download the calendar file.')
    );

    renderDetails();
    await screen.findByText(/Dec 25, 2026 at 2:30 PM/, { selector: 'span.followup-text' });
    await user.click(screen.getByRole('button', { name: /Add to calendar/i }));

    expect(await screen.findByText('Could not download the calendar file.')).toBeInTheDocument();
  });

  it('renders persisted activity entries and falls back for older records', async () => {
    applicationApi.getById.mockResolvedValue({
      ...baseApplication,
      activityLog: [{ type: 'status_changed', message: 'Status changed from Applied to Interview', createdAt: '2026-12-02T10:00:00.000Z' }],
    });
    const view = renderDetails();
    expect(await screen.findByRole('heading', { name: 'Activity Timeline' })).toBeInTheDocument();
    expect(screen.getByText('Status changed from Applied to Interview')).toBeInTheDocument();

    view.unmount();
    applicationApi.getById.mockResolvedValue({ ...baseApplication, activityLog: [] });
    renderDetails();
    expect(await screen.findByText('Application created')).toBeInTheDocument();
  });
});
