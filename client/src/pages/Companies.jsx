import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import applicationApi from '../api/applicationApi.js';
import EmptyState from '../components/common/EmptyState.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import { BuildingIcon, PlusIcon } from '../components/common/Icons.jsx';
import { APPLICATION_STATUSES } from '../utils/constants.js';
import { formatDate } from '../utils/dateUtils.js';
import { getMonogramTone } from '../utils/monogram.js';

const STAGE_RANK = Object.fromEntries(APPLICATION_STATUSES.map((status, index) => [status, index]));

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

/** Pick the most advanced active stage, falling back to the latest status for closed companies. */
function highestStage(roles) {
  const active = roles.filter((app) => !['Rejected', 'Withdrawn'].includes(app.status));
  const pool = active.length > 0 ? active : roles;
  return pool.reduce((best, app) =>
    (STAGE_RANK[app.status] ?? 0) > (STAGE_RANK[best.status] ?? 0) ? app : best
  );
}

export default function Companies() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    applicationApi
      .listAll()
      .then((items) => setApplications(items))
      .catch((err) => setError(err.message || 'Could not load companies.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const companies = useMemo(() => {
    const map = new Map();
    applications.forEach((app) => {
      const name = (app.companyName || '').trim();
      const key = name.toLowerCase();
      if (!map.has(key)) {
        map.set(key, { key, name, roles: [], modes: new Set(), locations: new Set() });
      }
      const entry = map.get(key);
      entry.roles.push(app);
      if (app.workMode) entry.modes.add(app.workMode);
      if (app.location) entry.locations.add(app.location.trim());
    });
    return [...map.values()]
      .map((entry) => {
        const roles = [...entry.roles].sort(
          (a, b) => String(b.applicationDate).localeCompare(String(a.applicationDate))
        );
        const lastApplied = roles.reduce(
          (latest, app) => {
            const value = String(app.applicationDate || '');
            return value > latest ? value : latest;
          },
          ''
        );
        return {
          ...entry,
          roles,
          lastApplied,
          top: highestStage(roles),
        };
      })
      .sort((a, b) => b.lastApplied.localeCompare(a.lastApplied) || a.name.localeCompare(b.name));
  }, [applications]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return companies;
    return companies.filter(
      (entry) =>
        entry.name.toLowerCase().includes(term) ||
        [...entry.locations].some((loc) => loc.toLowerCase().includes(term)) ||
        entry.roles.some((app) => `${app.jobRole} ${app.jobType}`.toLowerCase().includes(term))
    );
  }, [companies, search]);

  if (loading) return <LoadingState label="Loading companies..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="page-stack companies-page">
      <div className="page-head">
        <div>
          <h2>Companies</h2>
          <p className="muted">Every company you have applied to, grouped from your applications.</p>
        </div>
        <Link to="/applications/new" className="btn btn-primary">
          <PlusIcon size={16} />
          <span>Add Application</span>
        </Link>
      </div>

      {companies.length === 0 ? (
        <EmptyState
          icon={<BuildingIcon size={24} />}
          title="No companies yet"
          message="Companies appear here automatically as soon as you add applications."
        >
          <Link to="/applications/new" className="btn btn-primary">
            <PlusIcon size={16} />
            <span>Add Application</span>
          </Link>
        </EmptyState>
      ) : (
        <>
          <div className="companies-toolbar">
            <input
              type="search"
              className="board-search"
              placeholder="Search companies, roles or locations..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search companies"
            />
            <span className="muted small">
              {filtered.length} of {companies.length} companies
            </span>
          </div>

          {filtered.length === 0 ? (
            <EmptyState title="No matching companies" message="Try a different company name, role or location." />
          ) : (
            <div className="company-grid">
              {filtered.map((company) => {
                const isOpen = expanded === company.key;
                return (
                  <article className="card company-card" key={company.key}>
                    <div className="company-head">
                      <span className={`monogram monogram-lg monogram-${getMonogramTone(company.name)}`}>
                        {initials(company.name)}
                      </span>
                      <div className="company-id">
                        <h3>{company.name}</h3>
                        <span className="muted small">
                          {company.roles.length} role{company.roles.length === 1 ? '' : 's'} \u00b7 Last applied{' '}
                          {formatDate(company.lastApplied)}
                        </span>
                      </div>
                      <StatusBadge status={company.top.status} />
                    </div>

                    <div className="company-tags">
                      {[...company.modes].map((mode) => (
                        <span className="tag-chip" key={mode}>
                          {mode}
                        </span>
                      ))}
                      {[...company.locations].slice(0, 3).map((location) => (
                        <span className="tag-chip tag-location" key={location}>
                          {location}
                        </span>
                      ))}
                      {company.locations.size > 3 && (
                        <span className="tag-chip">+{company.locations.size - 3} more</span>
                      )}
                    </div>

                    <div className="company-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setExpanded(isOpen ? '' : company.key)}
                        aria-expanded={isOpen}
                      >
                        {isOpen ? 'Hide roles' : `View ${company.roles.length} role${company.roles.length === 1 ? '' : 's'}`}
                      </button>
                      <Link
                        to={`/applications/new?company=${encodeURIComponent(company.name)}`}
                        className="btn btn-secondary btn-sm"
                      >
                        <PlusIcon size={14} />
                        <span>Add Role</span>
                      </Link>
                    </div>

                    {isOpen && (
                      <ul className="company-roles">
                        {company.roles.map((app) => (
                          <li key={app._id}>
                            <Link to={`/applications/${app._id}`} className="company-role-link">
                              <span className="company-role-main">
                                <strong>{app.jobRole}</strong>
                                <small className="muted">
                                  {app.jobType} \u00b7 {app.workMode} \u00b7 Applied {formatDate(app.applicationDate)}
                                </small>
                              </span>
                              <StatusBadge status={app.status} />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
