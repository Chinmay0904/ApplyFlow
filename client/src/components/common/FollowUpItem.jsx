import { useState } from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge.jsx';
import {
  addDaysToDateString,
  describeFollowUpState,
  formatFollowUp,
  getFollowUpState,
  todayInTimezone,
  toDateInputValue,
} from '../../utils/dateUtils.js';

export default function FollowUpItem({ application, timeZone, onMarkDone, onReschedule }) {
  const state = getFollowUpState(application.followUpDate, timeZone);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [customDate, setCustomDate] = useState(
    () => toDateInputValue(application.followUpDate) || todayInTimezone(timeZone)
  );
  const [saving, setSaving] = useState(false);

  const today = todayInTimezone(timeZone);
  const presets = [
    { label: 'Tomorrow', date: addDaysToDateString(today, 1) },
    { label: '+3 days', date: addDaysToDateString(today, 3) },
    { label: '+1 week', date: addDaysToDateString(today, 7) },
  ];

  const reschedule = async (date) => {
    if (!date || !onReschedule) return;
    setSaving(true);
    try {
      await onReschedule(application, date);
      setRescheduleOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const showActions = Boolean(onMarkDone || onReschedule);

  return (
    <div className="followup-item">
      <Link to={`/applications/${application._id}`} className="followup-item-main">
        <div className="followup-main">
          <strong>{application.companyName}</strong>
          <small>{application.jobRole}</small>
        </div>
        <div className="followup-side">
          <span className={`followup-date followup-${state}`}>
            {formatFollowUp(application.followUpDate, application.followUpTime)}
            <em>{describeFollowUpState(application.followUpDate, timeZone)}</em>
          </span>
          <StatusBadge status={application.status} />
        </div>
      </Link>

      {showActions && (
        <div className="followup-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onMarkDone?.(application)}
            disabled={saving}
            title="Clear the follow-up date and mark it done"
          >
            Mark done
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setRescheduleOpen((open) => !open)}
            disabled={saving}
            aria-expanded={rescheduleOpen}
            title="Pick a new follow-up date"
          >
            Reschedule
          </button>
          <Link to={`/applications/${application._id}`} className="btn btn-ghost btn-sm">
            View
          </Link>

          {rescheduleOpen && (
            <div className="reschedule-pop" role="group" aria-label="Reschedule follow-up">
              {presets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => reschedule(preset.date)}
                  disabled={saving}
                >
                  {preset.label}
                </button>
              ))}
              <span className="reschedule-custom">
                <input
                  type="date"
                  value={customDate}
                  onChange={(event) => setCustomDate(event.target.value)}
                  aria-label="Custom follow-up date"
                  disabled={saving}
                />
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => reschedule(customDate)}
                  disabled={saving || !customDate}
                >
                  Apply
                </button>
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
