import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StatusBadge from '../StatusBadge.jsx';
import EmptyState from '../EmptyState.jsx';
import ErrorState from '../ErrorState.jsx';
import Notice from '../Notice.jsx';
import ConfirmDialog from '../ConfirmDialog.jsx';

describe('Common UI components', () => {
  it('renders the status label with a status class', () => {
    render(<StatusBadge status="Assessment" />);
    const badge = screen.getByText('Assessment');
    expect(badge).toHaveClass('badge', 'status-assessment');
  });

  it('renders an empty state with title, message and action', () => {
    render(
      <EmptyState title="No applications yet" message="Add your first application.">
        <button type="button">Add Application</button>
      </EmptyState>
    );
    expect(screen.getByText('No applications yet')).toBeInTheDocument();
    expect(screen.getByText('Add your first application.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add Application' })).toBeInTheDocument();
  });

  it('renders an error state and calls onRetry', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<ErrorState message="Could not load applications." onRetry={onRetry} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Could not load applications.');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders notices with role and closes them', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Notice type="error" onClose={onClose}>
        Invalid email or password
      </Notice>
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password');
    await user.click(screen.getByRole('button', { name: 'Dismiss message' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('focuses the confirm dialog, closes on Escape and restores focus', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();

    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open dialog
          </button>
          <ConfirmDialog
            open={open}
            title="Delete application?"
            message="This cannot be undone."
            onConfirm={() => setOpen(false)}
            onCancel={() => {
              setOpen(false);
              onCancel();
            }}
          />
        </>
      );
    }

    render(<Harness />);
    const trigger = screen.getByRole('button', { name: 'Open dialog' });
    await user.click(trigger);

    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();

    await user.keyboard('{Escape}');

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
