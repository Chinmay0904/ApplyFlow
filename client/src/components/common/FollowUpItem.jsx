import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge.jsx';
import {
  describeFollowUpState,
  formatFollowUp,
  getFollowUpState,
} from '../../utils/dateUtils.js';

export default function FollowUpItem({ application }) {
  const state = getFollowUpState(application.followUpDate);
  return (
    <Link to={`/applications/${application._id}`} className="followup-item">
      <div className="followup-main">
        <strong>{application.companyName}</strong>
        <small>{application.jobRole}</small>
      </div>
      <div className="followup-side">
        <span className={`followup-date followup-${state}`}>
          {formatFollowUp(application.followUpDate, application.followUpTime)}
          <em>{describeFollowUpState(application.followUpDate)}</em>
        </span>
        <StatusBadge status={application.status} />
      </div>
    </Link>
  );
}
