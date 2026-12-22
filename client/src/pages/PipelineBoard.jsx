import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import applicationApi from '../api/applicationApi.js';
import EmptyState from '../components/common/EmptyState.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import Notice from '../components/common/Notice.jsx';
import { BriefcaseIcon, PlusIcon } from '../components/common/Icons.jsx';
import { APPLICATION_STATUSES, JOB_TYPES } from '../utils/constants.js';
import { formatShortDate } from '../utils/dateUtils.js';
import { getMonogramTone } from '../utils/monogram.js';

function initials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || '?'
  );
}

export default function PipelineBoard() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [jobType, setJobType] = useState('All');
  const [dragOver, setDragOver] = useState('');
  const [draggingId, setDraggingId] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    applicationApi
      .listAll()
      .then((items) => setApplications(items))
      .catch((err) => setError(err.message || 'Could not load applications.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return applications.filter((app) => {
      if (jobType !== 'All' && app.jobType !== jobType) return false;
      if (!term) return true;
      return `${app.companyName} ${app.jobRole} ${app.location || ''}`.toLowerCase().includes(term);
    });
  }, [applications, search, jobType]);

  const columns = useMemo(() => {
    const map = Object.fromEntries(APPLICATION_STATUSES.map((status) => [status, []]));
    filtered.forEach((app) => {
      if (map[app.status]) map[app.status].push(app);
    });
    return map;
  }, [filtered]);

  const moveCard = async (id, nextStatus) => {
    const previous = applications.find((app) => app._id === id);
    if (!previous || previous.status === nextStatus) return;
    setNotice('');
    setApplications((items) =>
      items.map((app) => (app._id === id ? { ...app, status: nextStatus } : app))
    );
    try {
      const response = await applicationApi.update(id, { status: nextStatus });
      const updated = response?.data;
      if (updated) {
        setApplications((items) => items.map((app) => (app._id === id ? updated : app)));
      }
    } catch (err) {
      setApplications((items) =>
        items.map((app) => (app._id === id ? { ...app, status: previous.status } : app))
      );
      setNotice(err.message || 'Could not move the application. Please try again.');
    }
  };

  const handleDrop = (event, status) => {
    event.preventDefault();
    setDragOver('');
    setDraggingId('');
    const id = event.dataTransfer.getData('text/plain');
    if (id) moveCard(id, status);
  };

  if (loading) return <LoadingState label="Loading your pipeline..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const hasAny = applications.length > 0;

  return (
    <div className="page-stack board-page">
      <div className="page-head">
        <div>
          <h2>Pipeline Board</h2>
          <p className="muted">
            Drag cards between columns or use the status menu to move an application.
          </p>
        </div>
        <Link to="/applications/new" className="btn btn-primary">
          <PlusIcon size={16} />
          <span>Add Application</span>
        </Link>
      </div>

      {notice && (
        <Notice type="error" onClose={() => setNotice('')}>
          {notice}
        </Notice>
      )}

      {!hasAny ? (
        <EmptyState
          icon={<BriefcaseIcon size={24} />}
          title="No applications yet"
          message="Add your first application to see your pipeline come to life."
        >
          <Link to="/applications/new" className="btn btn-primary">
            <PlusIcon size={16} />
            <span>Add Application</span>
          </Link>
        </EmptyState>
      ) : (
        <>
          <div className="board-toolbar">
            <input
              type="search"
              className="board-search"
              placeholder="Search company, role or location..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search applications"
            />
            <div className="pill-row" role="group" aria-label="Filter by job type">
              {['All', ...JOB_TYPES].map((type) => (
                <button
                  key={type}
                  type="button"
                  className={`filter-pill${jobType === type ? ' is-active' : ''}`}
                  onClick={() => setJobType(type)}
                  aria-pressed={jobType === type}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="board-scroll">
            <div className="board-columns">
              {APPLICATION_STATUSES.map((status) => {
                const items = columns[status] || [];
                return (
                  <section
                    key={status}
                    className={`board-column${dragOver === status ? ' is-drag-over' : ''}`}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setDragOver(status);
                    }}
                    onDragLeave={() => setDragOver((current) => (current === status ? '' : current))}
                    onDrop={(event) => handleDrop(event, status)}
                    aria-label={`${status} column, ${items.length} applications`}
                  >
                    <header className={`board-column-head board-head-${status.toLowerCase()}`}>
                      <span className="board-status-dot" aria-hidden="true" />
                      <strong>{status}</strong>
                      <span className="board-count">{items.length}</span>
                    </header>
                    <div className="board-column-body">
                      {items.length === 0 ? (
                        <p className="board-empty">Drop applications here</p>
                      ) : (
                        items.map((app) => (
                          <article
                            key={app._id}
                            className={`board-card${draggingId === app._id ? ' is-dragging' : ''}`}
                            draggable
                            onDragStart={(event) => {
                              event.dataTransfer.setData('text/plain', app._id);
                              event.dataTransfer.effectAllowed = 'move';
                              setDraggingId(app._id);
                            }}
                            onDragEnd={() => {
                              setDraggingId('');
                              setDragOver('');
                            }}
                          >
                            <div className="board-card-top">
                              <span className={`monogram monogram-${getMonogramTone(app.companyName)}`}>
                                {initials(app.companyName)}
                              </span>
                              <div className="board-card-title">
                                <Link to={`/applications/${app._id}`} className="board-card-link">
                                  {app.jobRole}
                                </Link>
                                <span>{app.companyName}</span>
                              </div>
                            </div>
                            <div className="board-card-meta">
                              <span className="tag-chip">{app.jobType}</span>
                              <span className="tag-chip">{app.workMode}</span>
                            </div>
                            <div className="board-card-foot">
                              <span className="muted small">
                                Applied {formatShortDate(String(app.applicationDate).slice(0, 10))}
                              </span>
                            </div>
                            <label className="board-move">
                              <span className="sr-only">Move {app.jobRole} to status</span>
                              <select
                                value={app.status}
                                onChange={(event) => moveCard(app._id, event.target.value)}
                                aria-label={`Move ${app.jobRole} to status`}
                              >
                                {APPLICATION_STATUSES.map((option) => (
                                  <option key={option} value={option}>
                                    Move to: {option}
                                  </option>
                                ))}
                              </select>
                            </label>
                          </article>
                        ))
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
          {filtered.length === 0 && (
            <p className="muted board-no-match">No applications match these filters.</p>
          )}
        </>
      )}
    </div>
  );
}
