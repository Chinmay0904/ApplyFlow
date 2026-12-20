import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Applications from '../Applications.jsx';
import applicationApi from '../../api/applicationApi.js';

vi.mock('../../api/applicationApi.js', () => ({
  default: {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

function renderApplications() {
  return render(
    <MemoryRouter initialEntries={['/applications']}>
      <Routes>
        <Route path="/applications" element={<Applications />} />
        <Route path="/applications/new" element={<div>Add Application Page</div>} />
      </Routes>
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
      pagination: { page: 1, limit: 8, total: 0, totalPages: 0 },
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
      pagination: { page: 1, limit: 8, total: 1, totalPages: 1 },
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

  it('shows an error state with a retry button when the API fails', async () => {
    applicationApi.list.mockRejectedValueOnce(new Error('Cannot reach the server.'));
    applicationApi.list.mockResolvedValueOnce({
      items: [],
      pagination: { page: 1, limit: 8, total: 0, totalPages: 0 },
    });

    renderApplications();

    expect(await screen.findByText('Cannot reach the server.')).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('No applications yet')).toBeInTheDocument();
  });
});
