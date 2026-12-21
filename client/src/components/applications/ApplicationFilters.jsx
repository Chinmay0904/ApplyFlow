import { SearchIcon } from '../common/Icons.jsx';
import { APPLICATION_STATUSES, JOB_TYPES, SORT_OPTIONS, WORK_MODES } from '../../utils/constants.js';

export default function ApplicationFilters({
  search,
  onSearchChange,
  status,
  onStatusChange,
  jobType,
  onJobTypeChange,
  workMode,
  onWorkModeChange,
  sort,
  onSortChange,
  onClear,
  showClear,
}) {
  return (
    <div className="card filters-bar">
      <label className="filter-field filter-search">
        <span className="sr-only">Search by company or role</span>
        <div className="input-icon">
          <SearchIcon size={16} />
          <input
            type="search"
            placeholder="Search company or role..."
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            aria-label="Search by company or role"
          />
        </div>
      </label>

      <label className="filter-field">
        <span>Status</span>
        <select value={status} onChange={(event) => onStatusChange(event.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {APPLICATION_STATUSES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>

      <label className="filter-field">
        <span>Job type</span>
        <select
          value={jobType}
          onChange={(event) => onJobTypeChange(event.target.value)}
          aria-label="Filter by job type"
        >
          <option value="">All types</option>
          {JOB_TYPES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>

      <label className="filter-field">
        <span>Work mode</span>
        <select
          value={workMode}
          onChange={(event) => onWorkModeChange(event.target.value)}
          aria-label="Filter by work mode"
        >
          <option value="">All modes</option>
          {WORK_MODES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>

      <label className="filter-field">
        <span>Sort</span>
        <select value={sort} onChange={(event) => onSortChange(event.target.value)} aria-label="Sort applications">
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      {showClear && (
        <button type="button" className="btn btn-ghost btn-sm filters-clear" onClick={onClear}>
          Clear filters
        </button>
      )}
    </div>
  );
}
