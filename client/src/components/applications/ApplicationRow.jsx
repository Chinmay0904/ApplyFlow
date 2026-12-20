import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge.jsx';
import { EyeIcon, MapPinIcon, PencilIcon, TrashIcon } from '../common/Icons.jsx';
import { getInitials } from '../layout/Topbar.jsx';
import {
  describeFollowUpState,
  formatDate,
  formatFollowUp,
  getFollowUpState,
} from '../../utils/dateUtils.js';

export default function ApplicationRow({ application, onDelete, listSearch = '' }) {
  const followUpState = getFollowUpState(application.followUpDate);
  const detailsPath = `/applications/${application._id}`;
  // Carry the list filters so the back link on details/edit can restore them.
  const linkState = listSearch ? { listSearch } : undefined;

  return (
    <li className="app-row">
      <div className="app-row-main">
        <Link to={detailsPath} state={linkState} className="app-row-title">
          <span className="avatar avatar-sm">{getInitials(application.companyName)}</span>
          <span>
            <strong>{application.companyName}</strong>
            <small>{application.jobRole}</small>
          </span>
        </Link>
      </div>

      <div className="app-row-meta">
        <span className="chip">{application.jobType}</span>
        <span className="chip">{application.workMode}</span>
        {application.location && (
          <span className="meta-text">
            <MapPinIcon size={14} />
            {application.location}
          </span>
        )}
      </div>

      <div className="app-row-dates">
        <span className="meta-text">Applied {formatDate(application.applicationDate)}</span>
        {application.followUpDate ? (
          <span className={`meta-text followup-${followUpState}`}>
            Follow-up {formatFollowUp(application.followUpDate, application.followUpTime)} (
            {describeFollowUpState(application.followUpDate)})
          </span>
        ) : (
          <span className="meta-text muted">No follow-up date</span>
        )}
      </div>

      <div className="app-row-side">
        <StatusBadge status={application.status} />
        <div className="row-actions">
          <Link
            to={detailsPath}
            state={linkState}
            className="icon-btn"
            aria-label={`View ${application.companyName}`}
            title="View details"
          >
            <EyeIcon size={16} />
          </Link>
          <Link
            to={`${detailsPath}/edit`}
            state={linkState}
            className="icon-btn"
            aria-label={`Edit ${application.companyName}`}
            title="Edit application"
          >
            <PencilIcon size={16} />
          </Link>
          <button
            type="button"
            className="icon-btn icon-btn-danger"
            onClick={onDelete}
            aria-label={`Delete ${application.companyName}`}
            title="Delete application"
          >
            <TrashIcon size={16} />
          </button>
        </div>
      </div>
    </li>
  );
}
