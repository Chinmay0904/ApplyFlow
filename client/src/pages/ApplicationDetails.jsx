import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import applicationApi from '../api/applicationApi.js';
import LoadingState from '../components/common/LoadingState.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import Notice from '../components/common/Notice.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import {
  ArrowLeftIcon,
  DownloadIcon,
  ExternalLinkIcon,
  PencilIcon,
  TrashIcon,
} from '../components/common/Icons.jsx';
import {
  describeFollowUpState,
  formatDate,
  formatFollowUp,
  getFollowUpState,
} from '../utils/dateUtils.js';
import { saveBlob } from '../utils/download.js';
import { getInitials } from '../components/layout/Topbar.jsx';

function DetailItem({ label, children }) {
  return (
    <div className="detail-item">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export default function ApplicationDetails() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.message || '');
  const [actionError, setActionError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [downloadingCalendar, setDownloadingCalendar] = useState(false);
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
      const blob = await applicationApi.downloadCalendar(id);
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

  const followUpState = getFollowUpState(application.followUpDate);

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
            <span className="avatar avatar-lg" aria-hidden="true">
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
      </section>

      <section className="card">
        <div className="card-header">
          <h3>Application information</h3>
        </div>
        <dl className="detail-grid">
          <DetailItem label="Job type">{application.jobType}</DetailItem>
          <DetailItem label="Work mode">{application.workMode}</DetailItem>
          <DetailItem label="Location">{application.location || '\u2014'}</DetailItem>
          <DetailItem label="Salary or stipend">{application.salary || '\u2014'}</DetailItem>
          <DetailItem label="Application date">{formatDate(application.applicationDate)}</DetailItem>
          <DetailItem label="Follow-up">
            {application.followUpDate ? (
              <span className={`followup-text followup-${followUpState}`}>
                {formatFollowUp(application.followUpDate, application.followUpTime)} (
                {describeFollowUpState(application.followUpDate)})
              </span>
            ) : (
              'Not set'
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
        </div>
        {application.notes ? (
          <p className="pre-wrap">{application.notes}</p>
        ) : (
          <p className="muted">No notes yet. Use Edit to add reminders or interview details.</p>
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
