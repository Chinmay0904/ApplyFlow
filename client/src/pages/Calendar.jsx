import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import applicationApi from '../api/applicationApi.js';
import EmptyState from '../components/common/EmptyState.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import { CalendarIcon, DownloadIcon, PlusIcon } from '../components/common/Icons.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  addDaysToDateString,
  formatTime,
  getFollowUpState,
  todayInTimezone,
  toDateInputValue,
} from '../utils/dateUtils.js';
import { saveBlob } from '../utils/download.js';
import { getBrowserTimezone } from '../utils/timezones.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function buildMonthCells(year, month) {
  const first = new Date(Date.UTC(year, month, 1));
  const startWeekday = first.getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells = [];
  for (let i = 0; i < startWeekday; i += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    cells.push({ day, date });
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function formatEventDate(event) {
  const dateLabel = new Date(`${event.date}T00:00:00.000Z`).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return event.time ? `${dateLabel} at ${formatTime(event.time)}` : dateLabel;
}

export default function Calendar() {
  const { user } = useAuth();
  const timezone = user?.timezone || getBrowserTimezone();
  const today = todayInTimezone(timezone);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloadingId, setDownloadingId] = useState('');
  const [cursor, setCursor] = useState(() => {
    const [y, m] = today.split('-').map(Number);
    return { year: y, month: m - 1 };
  });
  const [selectedDate, setSelectedDate] = useState(today);

  const load = () => {
    setLoading(true);
    setError('');
    applicationApi
      .listAll()
      .then((items) => setApplications(items))
      .catch((err) => setError(err.message || 'Could not load calendar.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const eventsByDate = useMemo(() => {
    const map = new Map();
    const add = (date, event) => {
      if (!date) return;
      if (!map.has(date)) map.set(date, []);
      map.get(date).push(event);
    };
    applications.forEach((app) => {
      const appliedDate = toDateInputValue(app.applicationDate);
      if (appliedDate) {
        add(appliedDate, {
          id: `${app._id}-applied`,
          date: appliedDate,
          title: `${app.companyName} \u2014 ${app.jobRole}`,
          kind: 'Applied',
          app,
        });
      }
      const followDate = toDateInputValue(app.followUpDate);
      if (followDate) {
        const state = getFollowUpState(app.followUpDate, timezone);
        add(followDate, {
          id: `${app._id}-followup`,
          date: followDate,
          title: `${app.companyName} \u2014 ${app.jobRole}`,
          kind:
            state === 'overdue'
              ? 'Follow-up overdue'
              : state === 'today'
                ? 'Follow-up due today'
                : 'Follow-up',
          urgency: state,
          time: app.followUpTime || '',
          app,
        });
      }
    });
    return map;
  }, [applications, timezone]);

  const upcoming = useMemo(() => {
    const limit = addDaysToDateString(today, 45);
    const list = [];
    eventsByDate.forEach((events, date) => {
      if (date < today || date > limit) return;
      events.forEach((event) => {
        if (event.kind !== 'Applied') list.push(event);
      });
    });
    return list.sort((a, b) => a.date.localeCompare(b.date));
  }, [eventsByDate, today]);

  const cells = useMemo(() => buildMonthCells(cursor.year, cursor.month), [cursor]);
  const selectedEvents = eventsByDate.get(selectedDate) || [];

  const shiftMonth = (delta) => {
    setCursor((current) => {
      const date = new Date(Date.UTC(current.year, current.month + delta, 1));
      return { year: date.getUTCFullYear(), month: date.getUTCMonth() };
    });
  };

  const goToday = () => {
    const [y, m] = today.split('-').map(Number);
    setCursor({ year: y, month: m - 1 });
    setSelectedDate(today);
  };

  const handleDownload = async (event) => {
    const app = event.app;
    if (!app) return;
    setDownloadingId(event.id);
    try {
      const blob = await applicationApi.downloadCalendar(app._id, timezone);
      const safeName = `${app.companyName}-${app.jobRole}`
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/^-|-$/g, '');
      saveBlob(blob, `${safeName || 'application'}.ics`);
    } catch {
      setError('Could not download the calendar file. Please try again.');
    } finally {
      setDownloadingId('');
    }
  };

  if (loading) return <LoadingState label="Loading calendar..." />;
  if (error && applications.length === 0) return <ErrorState message={error} onRetry={load} />;

  const hasEvents = applications.some((app) => app.applicationDate || app.followUpDate);

  return (
    <div className="page-stack calendar-page">
      <div className="page-head">
        <div>
          <h2>Calendar</h2>
          <p className="muted">Application dates, assessments, interviews and follow-ups in one view.</p>
        </div>
        <Link to="/applications/new" className="btn btn-primary">
          <PlusIcon size={16} />
          <span>Add Application</span>
        </Link>
      </div>

      {error && (
        <p className="notice notice-error" role="alert">
          {error}
        </p>
      )}

      {!hasEvents ? (
        <EmptyState
          icon={<CalendarIcon size={24} />}
          title="Nothing on the calendar yet"
          message="Add an application with a date or follow-up and it will appear here."
        >
          <Link to="/applications/new" className="btn btn-primary">
            <PlusIcon size={16} />
            <span>Add Application</span>
          </Link>
        </EmptyState>
      ) : (
        <div className="calendar-layout">
          <section className="card calendar-card">
            <div className="calendar-head">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => shiftMonth(-1)}
                aria-label="Previous month"
              >
                &lsaquo;
              </button>
              <h3>
                {MONTH_NAMES[cursor.month]} {cursor.year}
              </h3>
              <div className="calendar-head-actions">
                <button type="button" className="btn btn-secondary btn-sm" onClick={goToday}>
                  Today
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => shiftMonth(1)}
                  aria-label="Next month"
                >
                  &rsaquo;
                </button>
              </div>
            </div>
            <div className="calendar-grid calendar-weekdays" aria-hidden="true">
              {WEEKDAYS.map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>
            <div className="calendar-grid">
              {cells.map((cell, index) => {
                if (!cell) return <span key={`empty-${index}`} className="calendar-cell is-empty" />;
                const events = eventsByDate.get(cell.date) || [];
                const isToday = cell.date === today;
                const isSelected = cell.date === selectedDate;
                return (
                  <button
                    key={cell.date}
                    type="button"
                    className={`calendar-cell${isToday ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}${events.length ? ' has-events' : ''}`}
                    onClick={() => setSelectedDate(cell.date)}
                    aria-label={`${cell.date}${events.length ? `, ${events.length} events` : ''}`}
                    aria-pressed={isSelected}
                  >
                    <span className="calendar-day">{cell.day}</span>
                    {events.length > 0 && (
                      <span className="calendar-dots" aria-hidden="true">
                        {events.slice(0, 3).map((event) => (
                          <i
                            key={event.id}
                            className={`calendar-dot${event.urgency ? ` urgency-${event.urgency}` : ''}`}
                          />
                        ))}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          <div className="calendar-side">
            <section className="card calendar-detail">
              <div className="card-header">
                <div>
                  <h3>Selected day</h3>
                  <span className="card-sub">{selectedDate}</span>
                </div>
              </div>
              {selectedEvents.length === 0 ? (
                <p className="muted">No events on this day.</p>
              ) : (
                <ul className="agenda-list">
                  {selectedEvents.map((event) => (
                    <li key={event.id} className={`agenda-item agenda-${event.urgency || 'applied'}`}>
                      <div className="agenda-top">
                        <span className="agenda-kind">{event.kind}</span>
                        <StatusBadge status={event.app.status} />
                      </div>
                      <strong>{event.title}</strong>
                      <span className="muted small">{formatEventDate(event)}</span>
                      <div className="agenda-actions">
                        <Link to={`/applications/${event.app._id}`} className="btn btn-secondary btn-sm">
                          View details
                        </Link>
                        {event.kind !== 'Applied' && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleDownload(event)}
                            disabled={downloadingId === event.id}
                          >
                            <DownloadIcon size={14} />
                            <span>{downloadingId === event.id ? 'Preparing...' : '.ics'}</span>
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card calendar-agenda">
              <div className="card-header">
                <div>
                  <h3>Upcoming agenda</h3>
                  <span className="card-sub">Follow-ups in the next 45 days</span>
                </div>
              </div>
              {upcoming.length === 0 ? (
                <p className="muted">No upcoming follow-ups scheduled.</p>
              ) : (
                <ul className="agenda-list">
                  {upcoming.map((event) => (
                    <li key={event.id} className={`agenda-item agenda-${event.urgency || 'upcoming'}`}>
                      <div className="agenda-top">
                        <span className="agenda-kind">{event.kind}</span>
                        <StatusBadge status={event.app.status} />
                      </div>
                      <strong>{event.title}</strong>
                      <span className="muted small">{formatEventDate(event)}</span>
                      <div className="agenda-actions">
                        <Link to={`/applications/${event.app._id}`} className="btn btn-secondary btn-sm">
                          View details
                        </Link>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleDownload(event)}
                          disabled={downloadingId === event.id}
                        >
                          <DownloadIcon size={14} />
                          <span>{downloadingId === event.id ? 'Preparing...' : '.ics'}</span>
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
