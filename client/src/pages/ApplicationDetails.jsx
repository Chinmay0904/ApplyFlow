import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import applicationApi from '../api/applicationApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import Notice from '../components/common/Notice.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import {
  ArrowLeftIcon,
  CheckIcon,
  DownloadIcon,
  ExternalLinkIcon,
  PencilIcon,
  TrashIcon,
} from '../components/common/Icons.jsx';
import {
  addDaysToDateString,
  describeFollowUpState,
  formatDate,
  formatFollowUp,
  getFollowUpState,
  todayInTimezone,
  toDateInputValue,
} from '../utils/dateUtils.js';
import { getBrowserTimezone } from '../utils/timezones.js';
import { saveBlob } from '../utils/download.js';
import { formatSalary } from '../utils/salary.js';
import { getMonogramTone } from '../utils/monogram.js';
import { TERMINAL_STATUSES } from '../utils/constants.js';
import { getInitials } from '../components/layout/Topbar.jsx';

const PIPELINE_STAGES = ['Wishlist', 'Applied', 'Assessment', 'Interview', 'Offer'];

function DetailItem({ label, children }) {
  return (
    <div className="detail-item">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function formatActivityTimestamp(value, timeZone) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Time unavailable';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  }).format(date);
}

export default function ApplicationDetails() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const timeZone = user?.timezone || getBrowserTimezone();

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.message || '');
  const [actionError, setActionError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [downloadingCalendar, setDownloadingCalendar] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);
  const statusRequestRef = useRef(0);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [savingFollowUp, setSavingFollowUp] = useState(false);
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesDraft, setNotesDraft] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  // Filters from the list page, so back/delete return to the same results.
  const listSearch = location.state?.listSearch || '';
  const applicationsPath = `/applications${listSearch}`;
  const detailState = listSearch ? { listSearch } : undefined;

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await applicationApi.getById(id);
      setApplication(data);
    } catch (err) {
      setError(err.message || 'Could not load the application.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (location.state?.message) setNotice(location.state.message);
  }, [location.state]);

  const handleDelete = async () => {
    setDeleting(true);
    setActionError('');
    try {
      await applicationApi.remove(id);
      navigate(applicationsPath, {
        replace: true,
        state: { message: 'Application deleted successfully' },
      });
    } catch (err) {
      setConfirmOpen(false);
      setActionError(err.message || 'Could not delete the application.');
    } finally {
      setDeleting(false);
    }
  };

  const handleCalendarDownload = async () => {
    setActionError('');
    setDownloadingCalendar(true);
    try {
      const blob = await applicationApi.downloadCalendar(id, timeZone);
      const slug =
        application.companyName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 40) || 'application';
      saveBlob(blob, `applyflow-${slug}.ics`);
    } catch (err) {
      setActionError(err.message || 'Could not download the calendar file.');
    } finally {
      setDownloadingCalendar(false);
    }
  };

  const changeStatus = async (status) => {
    if (status === application.status) return;
    const previousStatus = application.status;
    const requestId = statusRequestRef.current + 1;
    statusRequestRef.current = requestId;
    setNotice('');
    setActionError('');
    setSavingStatus(true);
    // Update the active stage immediately, then confirm with the API.
    setApplication((current) => ({ ...current, status }));
    try {
      const updated = await applicationApi.update(id, { status });
      if (statusRequestRef.current !== requestId) return;
      setApplication((current) => ({
        ...current,
        ...(updated && typeof updated === 'object' ? updated : {}),
        status,
      }));
      setNotice(`Status updated to ${status}`);
    } catch (err) {
      if (statusRequestRef.current !== requestId) return;
      setApplication((current) => ({ ...current, status: previousStatus }));
      setActionError(err.message || 'Could not update the status.');
    } finally {
      if (statusRequestRef.current === requestId) setSavingStatus(false);
    }
  };

  const handleMarkDone = async () => {
    setNotice('');
    setActionError('');
    setSavingFollowUp(true);
    try {
      const updated = await applicationApi.update(id, { followUpDate: null, followUpTime: null });
      setApplication((current) => ({ ...current, ...updated, followUpDate: null, followUpTime: null }));
      setNotice('Follow-up marked as done');
    } catch (err) {
      setActionError(err.message || 'Could not update the follow-up.');
    } finally {
      setSavingFollowUp(false);
    }
  };

  const openReschedule = () => {
    const today = todayInTimezone(timeZone);
    setRescheduleDate(
      application.followUpDate ? toDateInputValue(application.followUpDate) : addDaysToDateString(today, 1)
    );
    setRescheduleOpen((open) => !open);
  };

  const handleReschedule = async () => {
    if (!rescheduleDate) return;
    setNotice('');
    setActionError('');
    setSavingFollowUp(true);
    try {
      const payload = {
        followUpDate: rescheduleDate,
        followUpTime: application.followUpTime || null,
      };
      const updated = await applicationApi.update(id, payload);
      setApplication((current) => ({
        ...current,
        ...updated,
        followUpDate: new Date(`${rescheduleDate}T00:00:00.000Z`).toISOString(),
        followUpTime: current.followUpTime || null,
      }));
      setRescheduleOpen(false);
      setNotice(`Follow-up rescheduled to ${formatDate(`${rescheduleDate}T00:00:00.000Z`)}`);
    } catch (err) {
      setActionError(err.message || 'Could not reschedule the follow-up.');
    } finally {
      setSavingFollowUp(false);
    }
  };

  const startNotesEdit = () => {
    setNotesDraft(application.notes || '');
    setEditingNotes(true);
  };

  const handleSaveNotes = async () => {
    setNotice('');
    setActionError('');
    setSavingNotes(true);
    try {
      const notes = notesDraft.trim();
      const updated = await applicationApi.update(id, { notes });
      setApplication((current) => ({ ...current, ...updated, notes }));
      setEditingNotes(false);
      setNotice('Notes saved');
    } catch (err) {
      setActionError(err.message || 'Could not save your notes.');
    } finally {
      setSavingNotes(false);
    }
  };

  if (loading) return <LoadingState label="Loading application..." />;

  if (error || !application) {
    return (
      <div className="page-stack">
        <Link to={applicationsPath} className="back-link">
          <ArrowLeftIcon size={16} />
          Back to applications
        </Link>
        <ErrorState message={error || 'Application not found.'} onRetry={load} />
      </div>
    );
  }

  const followUpState = getFollowUpState(application.followUpDate, timeZone);
  const salaryText = formatSalary(application);
  const activeStageIndex = PIPELINE_STAGES.indexOf(application.status);
  const isTerminal = TERMINAL_STATUSES.includes(application.status);

  return (
    <div className="page-stack">
      <Link to={applicationsPath} className="back-link">
        <ArrowLeftIcon size={16} />
        Back to applications
      </Link>

      {notice && (
        <Notice type="success" onClose={() => setNotice('')}>
          {notice}
        </Notice>
      )}
      {actionError && (
        <Notice type="error" onClose={() => setActionError('')}>
          {actionError}
        </Notice>
      )}

      <section className="card detail-header">
        <div className="detail-title">
          <div className="detail-title-main">
            <span
              className={`avatar avatar-lg avatar-tone-${getMonogramTone(application.companyName)}`}
              aria-hidden="true"
            >
              {getInitials(application.companyName)}
            </span>
            <div>
              <div className="detail-title-row">
                <h2>{application.companyName}</h2>
                <StatusBadge status={application.status} />
              </div>
              <p className="detail-role">{application.jobRole}</p>
            </div>
          </div>
          <div className="detail-actions">
            {application.followUpDate && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleCalendarDownload}
                disabled={downloadingCalendar}
                title="Download a calendar file for this follow-up"
              >
                <DownloadIcon size={15} />
                {downloadingCalendar ? 'Preparing...' : 'Add to calendar (.ics)'}
              </button>
            )}
            <Link
              to={`/applications/${application._id}/edit`}
              state={detailState}
              className="btn btn-secondary btn-sm"
            >
              <PencilIcon size={15} />
              Edit
            </Link>
            <button
              type="button"
              className="btn btn-danger-outline btn-sm"
              onClick={() => setConfirmOpen(true)}
            >
              <TrashIcon size={15} />
              Delete
            </button>
          </div>
        </div>

        <div className="pipeline-block" aria-label="Pipeline stage">
          <div className="pipeline-head">
            <span className="pipeline-label">Pipeline stage</span>
            <span className="pipeline-hint">
              {savingStatus ? 'Saving...' : 'Click a stage to update the status'}
            </span>
          </div>
          <ol className="pipeline-stepper">
            {PIPELINE_STAGES.map((stage, index) => {
              const isCurrent = application.status === stage;
              const isDone = activeStageIndex > index;
              return (
                <li key={stage} className="pipeline-step">
                  <button
                    type="button"
                    className={`pipeline-step-btn${isCurrent ? ' is-current' : ''}${
                      isDone ? ' is-done' : ''
                    }`}
                    onClick={() => changeStatus(stage)}
                    aria-current={isCurrent ? 'step' : undefined}
                    aria-label={`Set status to ${stage}`}
                    title={isCurrent ? `Current stage: ${stage}` : `Move to ${stage}`}
                  >
                    <span className="pipeline-dot">
                      {isDone ? <CheckIcon size={12} /> : index + 1}
                    </span>
                    <span className="pipeline-name">{stage}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="pipeline-terminal">
            <span className="pipeline-terminal-label">Close application:</span>
            {TERMINAL_STATUSES.map((terminal) => (
              <button
                key={terminal}
                type="button"
                className={`btn btn-sm pipeline-terminal-btn${
                  application.status === terminal ? ' is-active' : ''
                }`}
                onClick={() => changeStatus(terminal)}
                aria-pressed={application.status === terminal}
                aria-label={`Set status to ${terminal}`}
              >
                {terminal}
              </button>
            ))}
            {isTerminal && (
              <span className="pipeline-hint">This application is closed.</span>
            )}
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <h3>Application information</h3>
        </div>
        <dl className="detail-grid">
          <DetailItem label="Job type">{application.jobType}</DetailItem>
          <DetailItem label="Work mode">{application.workMode}</DetailItem>
          <DetailItem label="Location">{application.location || '\u2014'}</DetailItem>
          <DetailItem label="Salary or stipend">{salaryText || '\u2014'}</DetailItem>
          <DetailItem label="Application date">{formatDate(application.applicationDate)}</DetailItem>
          <DetailItem label="Follow-up">
            {application.followUpDate ? (
              <span className={`followup-text followup-${followUpState}`}>
                {formatFollowUp(application.followUpDate, application.followUpTime)} (
                {describeFollowUpState(application.followUpDate, timeZone)})
              </span>
            ) : (
              'Not set'
            )}
            <div className="detail-followup-actions">
              {application.followUpDate ? (
                <>
                  <button
                    type="button"
                    className="btn btn-secondary btn-xs"
                    onClick={handleMarkDone}
                    disabled={savingFollowUp}
                    title="Clear the follow-up date"
                  >
                    Mark done
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-xs"
                    onClick={openReschedule}
                    disabled={savingFollowUp}
                    aria-expanded={rescheduleOpen}
                  >
                    Reschedule
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary btn-xs"
                  onClick={openReschedule}
                  disabled={savingFollowUp}
                  aria-expanded={rescheduleOpen}
                >
                  Set follow-up
                </button>
              )}
            </div>
            {rescheduleOpen && (
              <div className="reschedule-pop reschedule-pop-inline" role="group" aria-label="Reschedule follow-up">
                <input
                  type="date"
                  value={rescheduleDate}
                  onChange={(event) => setRescheduleDate(event.target.value)}
                  aria-label="New follow-up date"
                  disabled={savingFollowUp}
                />
                <button
                  type="button"
                  className="btn btn-primary btn-xs"
                  onClick={handleReschedule}
                  disabled={savingFollowUp || !rescheduleDate}
                >
                  {savingFollowUp ? 'Saving...' : 'Save date'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => setRescheduleOpen(false)}
                  disabled={savingFollowUp}
                >
                  Cancel
                </button>
              </div>
            )}
          </DetailItem>
          <DetailItem label="Source URL">
            {application.sourceUrl ? (
              <a
                href={application.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link detail-link"
              >
                {application.sourceUrl}
                <ExternalLinkIcon size={14} />
              </a>
            ) : (
              '\u2014'
            )}
          </DetailItem>
          <DetailItem label="Added on">{formatDate(application.createdAt)}</DetailItem>
          <DetailItem label="Last updated">{formatDate(application.updatedAt)}</DetailItem>
        </dl>
      </section>

      <section className="card">
        <div className="card-header">
          <h3>Job description</h3>
        </div>
        {application.jobDescription ? (
          <p className="pre-wrap">{application.jobDescription}</p>
        ) : (
          <p className="muted">No job description added.</p>
        )}
      </section>

      <section className="card">
        <div className="card-header">
          <h3>Personal notes</h3>
          {!editingNotes && (
            <button type="button" className="btn btn-ghost btn-xs" onClick={startNotesEdit}>
              <PencilIcon size={14} />
              {application.notes ? 'Edit notes' : 'Add notes'}
            </button>
          )}
        </div>
        {editingNotes ? (
          <div className="notes-editor">
            <label className="sr-only" htmlFor="detail-notes">
              Personal notes
            </label>
            <textarea
              id="detail-notes"
              rows={4}
              value={notesDraft}
              onChange={(event) => setNotesDraft(event.target.value)}
              placeholder="Recruiter name, interview rounds, reminders..."
              disabled={savingNotes}
            />
            <div className="notes-editor-actions">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleSaveNotes}
                disabled={savingNotes}
              >
                {savingNotes ? 'Saving...' : 'Save notes'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setEditingNotes(false)}
                disabled={savingNotes}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : application.notes ? (
          <p className="pre-wrap">{application.notes}</p>
        ) : (
          <p className="muted">No notes yet. Add reminders or interview details.</p>
        )}
      </section>

      <section className="card activity-card" aria-labelledby="activity-title">
        <div className="card-header">
          <h3 id="activity-title">Activity Timeline</h3>
        </div>
        {application.activityLog?.length ? (
          <ol className="activity-timeline">
            {[...application.activityLog].reverse().map((entry, index) => (
              <li className="activity-entry" key={entry._id || `${entry.type}-${entry.createdAt}-${index}`}>
                <span className="activity-marker" aria-hidden="true" />
                <div className="activity-copy">
                  <p>{entry.message}</p>
                  <time dateTime={entry.createdAt}>{formatActivityTimestamp(entry.createdAt, timeZone)}</time>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <ol className="activity-timeline">
            <li className="activity-entry">
              <span className="activity-marker" aria-hidden="true" />
              <div className="activity-copy">
                <p>Application created</p>
                <time dateTime={application.createdAt}>{formatActivityTimestamp(application.createdAt, timeZone)}</time>
              </div>
            </li>
          </ol>
        )}
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete application?"
        message={`This permanently deletes the application for ${application.companyName} (${application.jobRole}).`}
        confirmLabel="Delete application"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deleting) setConfirmOpen(false);
        }}
      />
    </div>
  );
}
