import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import applicationApi from '../api/applicationApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import useDebouncedValue from '../hooks/useDebouncedValue.js';
import ApplicationFilters from '../components/applications/ApplicationFilters.jsx';
import ApplicationRow from '../components/applications/ApplicationRow.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import Notice from '../components/common/Notice.jsx';
import Pagination from '../components/common/Pagination.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import {
  BriefcaseIcon,
  DownloadIcon,
  SearchIcon,
  UploadIcon,
} from '../components/common/Icons.jsx';
import {
  APPLICATION_STATUSES,
  JOB_TYPES,
  PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
  SORT_OPTIONS,
  WORK_MODES,
} from '../utils/constants.js';
import { todayUTC } from '../utils/dateUtils.js';
import { saveBlob } from '../utils/download.js';
import { getBrowserTimezone } from '../utils/timezones.js';

const DEFAULT_FILTERS = { status: '', jobType: '', workMode: '', sort: 'newest', page: 1, limit: PAGE_SIZE };

const SAMPLE_CSV = [
  'companyName,jobRole,jobType,workMode,location,applicationDate,status,sourceUrl,salary,followUpDate,followUpTime,notes,jobDescription',
  'Acme Corp,Frontend Intern,Internship,Remote,Bengaluru,2026-12-20,Applied,https://acme.example/careers,25000,2026-12-27,10:00,Referred by senior,React internship role',
].join('\n');

/** Read list filters from the URL so they survive refresh and Back navigation. */
function readFilters(searchParams) {
  const status = searchParams.get('status') || '';
  const jobType = searchParams.get('jobType') || '';
  const workMode = searchParams.get('workMode') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number.parseInt(searchParams.get('page') || '1', 10);
  const limit = Number.parseInt(searchParams.get('limit') || String(PAGE_SIZE), 10);
  return {
    status: APPLICATION_STATUSES.includes(status) ? status : '',
    jobType: JOB_TYPES.includes(jobType) ? jobType : '',
    workMode: WORK_MODES.includes(workMode) ? workMode : '',
    sort: SORT_OPTIONS.some((option) => option.value === sort) ? sort : 'newest',
    page: Number.isInteger(page) && page > 0 ? page : 1,
    limit: PAGE_SIZE_OPTIONS.includes(limit) ? limit : PAGE_SIZE,
  };
}

export default function Applications() {
  const location = useLocation();
  const { user } = useAuth();
  const timeZone = user?.timezone || getBrowserTimezone();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(() => searchParams.get('search') || '');
  const debouncedSearch = useDebouncedValue(searchInput, 350);
  const [filters, setFilters] = useState(() => readFilters(searchParams));
  const [data, setData] = useState({
    items: [],
    pagination: { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.message || '');
  const [actionError, setActionError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [csvHelpOpen, setCsvHelpOpen] = useState(false);
  const fileInputRef = useRef(null);
  const requestId = useRef(0);

  useEffect(() => {
    if (location.state?.message) setNotice(location.state.message);
  }, [location.state]);

  const appliedSearch = debouncedSearch.trim();

  // A new search always goes back to page 1. The first value comes from the URL.
  const lastSearchRef = useRef(appliedSearch);
  useEffect(() => {
    if (lastSearchRef.current === appliedSearch) return;
    lastSearchRef.current = appliedSearch;
    setFilters((current) => (current.page === 1 ? current : { ...current, page: 1 }));
  }, [appliedSearch]);

  // Keep the URL in sync with the applied search, filters, sort, page and page size.
  useEffect(() => {
    const next = new URLSearchParams();
    if (appliedSearch) next.set('search', appliedSearch);
    if (filters.status) next.set('status', filters.status);
    if (filters.jobType) next.set('jobType', filters.jobType);
    if (filters.workMode) next.set('workMode', filters.workMode);
    if (filters.sort !== 'newest') next.set('sort', filters.sort);
    if (filters.page > 1) next.set('page', String(filters.page));
    if (filters.limit !== PAGE_SIZE) next.set('limit', String(filters.limit));
    setSearchParams(next, { replace: true });
  }, [appliedSearch, filters, setSearchParams]);

  const fetchApplications = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const params = {
        page: filters.page,
        limit: filters.limit,
        sort: filters.sort,
      };
      if (appliedSearch) params.search = appliedSearch;
      if (filters.status) params.status = filters.status;
      if (filters.jobType) params.jobType = filters.jobType;
      if (filters.workMode) params.workMode = filters.workMode;

      const result = await applicationApi.list(params);
      if (id === requestId.current) setData(result);
    } catch (err) {
      if (id === requestId.current) setError(err.message || 'Could not load applications.');
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [
    appliedSearch,
    filters.page,
    filters.limit,
    filters.sort,
    filters.status,
    filters.jobType,
    filters.workMode,
  ]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const hasActiveFilters = Boolean(
    appliedSearch || filters.status || filters.jobType || filters.workMode
  );

  const clearFilters = () => {
    setSearchInput('');
    setFilters({ ...DEFAULT_FILTERS });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionError('');
    try {
      await applicationApi.remove(deleteTarget._id);
      setDeleteTarget(null);
      setNotice('Application deleted successfully');
      if (data.items.length === 1 && filters.page > 1) {
        setFilters((current) => ({ ...current, page: current.page - 1 }));
      } else {
        await fetchApplications();
      }
    } catch (err) {
      setDeleteTarget(null);
      setActionError(err.message || 'Could not delete the application.');
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = async () => {
    setNotice('');
    setActionError('');
    setExporting(true);
    try {
      const blob = await applicationApi.exportCsv();
      saveBlob(blob, `applyflow-applications-${todayUTC()}.csv`);
    } catch (err) {
      setActionError(err.message || 'Could not export applications.');
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadSample = () => {
    saveBlob(new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8' }), 'applyflow-sample.csv');
  };

  const handleImportFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setNotice('');
    setActionError('');

    if (file.size > 500 * 1024) {
      setActionError('CSV file is too large. The maximum size is 500 KB.');
      return;
    }

    setImporting(true);
    try {
      const text = await file.text();
      const response = await applicationApi.importCsv(text);
      const { imported, skipped, totalRows, errors = [] } = response.data;
      const firstError = errors[0];

      if (imported > 0) {
        const skippedText =
          skipped > 0 && firstError
            ? ` Skipped ${skipped}. Row ${firstError.row}: ${firstError.message}${
                skipped > 1 ? ` (+${skipped - 1} more)` : ''
              }`
            : '';
        setNotice(`Imported ${imported} of ${totalRows} applications.${skippedText}`);
        // Show the full list again so the imported rows are visible.
        setSearchInput('');
        setFilters({ ...DEFAULT_FILTERS });
        await fetchApplications();
      } else {
        const reason = firstError
          ? ` Row ${firstError.row}: ${firstError.message}${
              errors.length > 1 ? ` (+${errors.length - 1} more)` : ''
            }`
          : '';
        setActionError(`No applications were imported.${reason}`);
      }
    } catch (err) {
      setActionError(err.message || 'Could not import the CSV file.');
    } finally {
      setImporting(false);
    }
  };

  const { pagination } = data;
  const showingFrom = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const showingTo = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h2>My Applications</h2>
          <p>Search, filter and manage every internship and job application.</p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExport}
            disabled={exporting || importing}
            title="Download all your applications as a CSV file"
          >
            <DownloadIcon size={16} />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => fileInputRef.current?.click()}
            disabled={importing || exporting}
            title="Import applications from a CSV file"
          >
            <UploadIcon size={16} />
            {importing ? 'Importing...' : 'Import CSV'}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            aria-label="Import applications from CSV file"
            onChange={handleImportFile}
            tabIndex={-1}
          />
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setCsvHelpOpen((open) => !open)}
            aria-expanded={csvHelpOpen}
          >
            CSV format
          </button>
        </div>
      </div>

      {csvHelpOpen && (
        <div className="card csv-help">
          <div className="csv-help-text">
            <strong>CSV import format</strong>
            <p>
              Row 1 must be a header. Required columns: <code>companyName</code>,{' '}
              <code>jobRole</code>, <code>jobType</code>, <code>workMode</code>,{' '}
              <code>applicationDate</code> (YYYY-MM-DD). Optional columns: location, sourceUrl,
              salary, status, followUpDate, followUpTime (HH:mm), notes, jobDescription. Bad rows
              are skipped and reported by row number.
            </p>
          </div>
          <div className="csv-help-actions">
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleDownloadSample}>
              <DownloadIcon size={15} />
              Download sample CSV
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setCsvHelpOpen(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}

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

      <ApplicationFilters
        search={searchInput}
        onSearchChange={setSearchInput}
        status={filters.status}
        onStatusChange={(value) => setFilters((current) => ({ ...current, status: value, page: 1 }))}
        jobType={filters.jobType}
        onJobTypeChange={(value) => setFilters((current) => ({ ...current, jobType: value, page: 1 }))}
        workMode={filters.workMode}
        onWorkModeChange={(value) =>
          setFilters((current) => ({ ...current, workMode: value, page: 1 }))
        }
        sort={filters.sort}
        onSortChange={(value) => setFilters((current) => ({ ...current, sort: value, page: 1 }))}
        onClear={clearFilters}
        showClear={hasActiveFilters}
      />

      <div className="card card-list">
        {loading ? (
          <LoadingState label="Loading applications..." />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchApplications} />
        ) : data.items.length === 0 ? (
          hasActiveFilters ? (
            <EmptyState
              icon={<SearchIcon size={24} />}
              title="No matching applications"
              message="Try a different search or clear the filters to see all applications."
            >
              <button type="button" className="btn btn-secondary btn-sm" onClick={clearFilters}>
                Clear filters
              </button>
            </EmptyState>
          ) : (
            <EmptyState
              icon={<BriefcaseIcon size={24} />}
              title="No applications yet"
              message="Start tracking your internship and job applications here."
            >
              <Link to="/applications/new" className="btn btn-primary btn-sm">
                Add your first application
              </Link>
            </EmptyState>
          )
        ) : (
          <>
            <div className="list-summary">
              Showing {showingFrom}&ndash;{showingTo} of {pagination.total} applications
            </div>
            <ul className="app-list">
              {data.items.map((application) => (
                <ApplicationRow
                  key={application._id}
                  application={application}
                  listSearch={location.search}
                  timeZone={timeZone}
                  onDelete={() => setDeleteTarget(application)}
                />
              ))}
            </ul>
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              onChange={(page) => setFilters((current) => ({ ...current, page }))}
              pageSize={filters.limit}
              pageSizeOptions={PAGE_SIZE_OPTIONS}
              onPageSizeChange={(limit) => setFilters((current) => ({ ...current, limit, page: 1 }))}
            />
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete application?"
        message={
          deleteTarget
            ? `This permanently deletes the application for ${deleteTarget.companyName} (${deleteTarget.jobRole}).`
            : ''
        }
        confirmLabel="Delete application"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
