import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import Applications from '../Applications.jsx';
import applicationApi from '../../api/applicationApi.js';

vi.mock('../../api/applicationApi.js', () => ({
  default: {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    downloadCalendar: vi.fn(),
    exportCsv: vi.fn(),
    importCsv: vi.fn(),
  },
}));

vi.mock('../../context/AuthContext.jsx', () => ({
  useAuth: () => ({ user: { timezone: 'Asia/Kolkata' } }),
}));

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname + location.search}</div>;
}

function renderApplications(initialEntry = '/applications') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/applications" element={<Applications />} />
        <Route path="/applications/new" element={<div>Add Application Page</div>} />
      </Routes>
      <LocationProbe />
    </MemoryRouter>
  );
}

describe('Applications page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows the empty state with a link to add the first application', async () => {
    applicationApi.list.mockResolvedValue({
      items: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
    });

    renderApplications();

    expect(await screen.findByText('No applications yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add your first application' })).toHaveAttribute(
      'href',
      '/applications/new'
    );
  });

  it('shows application rows with status badges and pagination info', async () => {
    applicationApi.list.mockResolvedValue({
      items: [
        {
          _id: '65f000000000000000000001',
          companyName: 'Frigga Cloud Labs',
          jobRole: 'Software Developer Intern',
          jobType: 'Internship',
          workMode: 'Remote',
          location: 'Pune, India',
          applicationDate: '2026-12-01T00:00:00.000Z',
          status: 'Assessment',
          followUpDate: '2026-12-25T00:00:00.000Z',
        },
      ],
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });

    renderApplications();

    expect(await screen.findByText('Frigga Cloud Labs')).toBeInTheDocument();
    expect(screen.getByText('Assessment', { selector: '.badge' })).toBeInTheDocument();
    expect(screen.getByText('Showing 1\u20131 of 1 applications')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View Frigga Cloud Labs' })).toHaveAttribute(
      'href',
      '/applications/65f000000000000000000001'
    );
  });

  it('restores search, filters, sort and page from the URL', async () => {
    applicationApi.list.mockResolvedValue({
      items: [],
      pagination: { page: 2, limit: 10, total: 9, totalPages: 2 },
    });

    renderApplications('/applications?search=frigga&status=Assessment&sort=oldest&page=2');

    expect(await screen.findByText('No matching applications')).toBeInTheDocument();
    expect(applicationApi.list).toHaveBeenCalledWith({
      page: 2,
      limit: 10,
      sort: 'oldest',
      search: 'frigga',
      status: 'Assessment',
    });
    expect(screen.getByLabelText('Filter by status')).toHaveValue('Assessment');
    expect(screen.getByLabelText('Sort applications')).toHaveValue('oldest');
  });

  it('writes applied filters to the URL and resets the page', async () => {
    const user = userEvent.setup();
    applicationApi.list.mockResolvedValue({
      items: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
    });

    renderApplications('/applications?page=2');
    await screen.findByText('No applications yet');

    await user.selectOptions(screen.getByLabelText('Filter by status'), 'Offer');

    expect(screen.getByTestId('location')).toHaveTextContent('?status=Offer');
    expect(screen.getByLabelText('Filter by status')).toHaveValue('Offer');
    await waitFor(() => {
      expect(applicationApi.list).toHaveBeenLastCalledWith({
        page: 1,
        limit: 10,
        sort: 'newest',
        status: 'Offer',
      });
    });
  });

  it('exports applications as a CSV download', async () => {
    const user = userEvent.setup();
    applicationApi.list.mockResolvedValue({
      items: [],
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });
    applicationApi.exportCsv.mockResolvedValue(new Blob(['companyName\nAcme'], { type: 'text/csv' }));
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    renderApplications();
    await screen.findByText('No applications yet');
    await user.click(screen.getByRole('button', { name: 'Export CSV' }));

    await waitFor(() => expect(applicationApi.exportCsv).toHaveBeenCalledTimes(1));
    expect(createObjectURL).toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalled();

    createObjectURL.mockRestore();
    revokeObjectURL.mockRestore();
    clickSpy.mockRestore();
  });

  it('imports a CSV file and shows the import summary', async () => {
    const user = userEvent.setup();
    applicationApi.list.mockResolvedValue({
      items: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
    });
    applicationApi.importCsv.mockResolvedValue({
      success: true,
      message: 'Imported 1 of 2 applications',
      data: {
        totalRows: 2,
        imported: 1,
        skipped: 1,
        errors: [{ row: 3, message: 'Status must be one of: Applied' }],
      },
    });

    renderApplications();
    await screen.findByText('No applications yet');

    const csv = 'companyName,jobRole\nAcme,Dev\n';
    const file = new File([csv], 'apps.csv', { type: 'text/csv' });
    await user.upload(screen.getByLabelText('Import applications from CSV file'), file);

    await waitFor(() => expect(applicationApi.importCsv).toHaveBeenCalledWith(csv));
    expect(await screen.findByText(/Imported 1 of 2 applications/)).toBeInTheDocument();
    expect(screen.getByText(/Row 3: Status must be one of: Applied/)).toBeInTheDocument();
  });

  it('shows an error when the import fails', async () => {
    const user = userEvent.setup();
    applicationApi.list.mockResolvedValue({
      items: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
    });
    applicationApi.importCsv.mockRejectedValue(new Error('CSV is missing required columns: jobType'));

    renderApplications();
    await screen.findByText('No applications yet');

    const file = new File(['companyName\nAcme\n'], 'apps.csv', { type: 'text/csv' });
    await user.upload(screen.getByLabelText('Import applications from CSV file'), file);

    expect(
      await screen.findByText('CSV is missing required columns: jobType')
    ).toBeInTheDocument();
  });

  it('shows follow-up state in the profile timezone at the UTC day boundary', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-12-22T20:00:00.000Z'));
    try {
      applicationApi.list.mockResolvedValue({
        items: [
          {
            _id: '65f000000000000000000002',
            companyName: 'Timezone Test Co',
            jobRole: 'Software Developer Intern',
            jobType: 'Internship',
            workMode: 'Remote',
            applicationDate: '2026-12-01T00:00:00.000Z',
            status: 'Applied',
            followUpDate: '2026-12-23T00:00:00.000Z',
          },
        ],
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      });

      renderApplications();

      expect(
        await screen.findByText(/Follow-up Dec 23, 2026 \(Due today\)/)
      ).toBeInTheDocument();
      expect(
        screen.queryByText(/Follow-up Dec 23, 2026 \(Upcoming\)/)
      ).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows an error state with a retry button when the API fails', async () => {
    applicationApi.list.mockRejectedValueOnce(new Error('Cannot reach the server.'));
    applicationApi.list.mockResolvedValueOnce({
      items: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
    });

    renderApplications();

    expect(await screen.findByText('Cannot reach the server.')).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('No applications yet')).toBeInTheDocument();
  });
});
