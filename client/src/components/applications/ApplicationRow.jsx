import { Link, useNavigate } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge.jsx';
import { EyeIcon, MapPinIcon, PencilIcon, TrashIcon } from '../common/Icons.jsx';
import { getInitials } from '../layout/Topbar.jsx';
import { getMonogramTone } from '../../utils/monogram.js';
import {
  describeFollowUpState,
  formatDate,
  formatFollowUp,
  getFollowUpState,
} from '../../utils/dateUtils.js';

export default function ApplicationRow({ application, onDelete, listSearch = '', timeZone }) {
  const navigate = useNavigate();
  const followUpState = getFollowUpState(application.followUpDate, timeZone);
  const detailsPath = `/applications/${application._id}`;
  // Carry the list filters so the back link on details/edit can restore them.
  const linkState = listSearch ? { listSearch } : undefined;

  const openDetails = (event) => {
    // Ignore clicks on the action buttons and links inside the row.
    if (event.target.closest('a, button')) return;
    navigate(detailsPath, { state: linkState });
  };

  return (
    <li className="app-row app-row-clickable" onClick={openDetails}>
      <div className="app-row-main">
        <Link to={detailsPath} state={linkState} className="app-row-title">
          <span className={`avatar avatar-sm avatar-tone-${getMonogramTone(application.companyName)}`}>
            {getInitials(application.companyName)}
          </span>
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
          <span
            className={`meta-text followup-text followup-${followUpState}`}
            title={describeFollowUpState(application.followUpDate, timeZone)}
          >
            Follow-up {formatFollowUp(application.followUpDate, application.followUpTime)} (
            {describeFollowUpState(application.followUpDate, timeZone)})
          </span>
        ) : (
          <span className="meta-text followup-none" title="No follow-up date set">
            No follow-up
          </span>
        )}
      </div>

      <div className="app-row-side">
        <StatusBadge status={application.status} />
        <div className="row-actions" onClick={(event) => event.stopPropagation()}>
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
