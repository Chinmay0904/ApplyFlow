import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import applicationApi from '../api/applicationApi.js';
import useDebouncedValue from '../hooks/useDebouncedValue.js';
import ApplicationFilters from '../components/applications/ApplicationFilters.jsx';
import ApplicationRow from '../components/applications/ApplicationRow.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import Notice from '../components/common/Notice.jsx';
import Pagination from '../components/common/Pagination.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import { BriefcaseIcon, PlusIcon, SearchIcon } from '../components/common/Icons.jsx';
import { PAGE_SIZE } from '../utils/constants.js';

export default function Applications() {
  const location = useLocation();
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebouncedValue(searchInput, 350);
  const [filters, setFilters] = useState({ status: '', jobType: '', sort: 'newest', page: 1 });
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
  const requestId = useRef(0);

  useEffect(() => {
    if (location.state?.message) setNotice(location.state.message);
  }, [location.state]);

  // A new search always goes back to page 1.
  useEffect(() => {
    setFilters((current) => (current.page === 1 ? current : { ...current, page: 1 }));
  }, [debouncedSearch]);

  const fetchApplications = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const params = {
        page: filters.page,
        limit: PAGE_SIZE,
        sort: filters.sort,
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (filters.status) params.status = filters.status;
      if (filters.jobType) params.jobType = filters.jobType;

      const result = await applicationApi.list(params);
      if (id === requestId.current) setData(result);
    } catch (err) {
      if (id === requestId.current) setError(err.message || 'Could not load applications.');
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [debouncedSearch, filters.page, filters.sort, filters.status, filters.jobType]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const hasActiveFilters = Boolean(debouncedSearch.trim() || filters.status || filters.jobType);

  const clearFilters = () => {
    setSearchInput('');
    setFilters({ status: '', jobType: '', sort: 'newest', page: 1 });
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
        <Link to="/applications/new" className="btn btn-primary">
          <PlusIcon size={16} />
          Add Application
        </Link>
      </div>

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
                  onDelete={() => setDeleteTarget(application)}
                />
              ))}
            </ul>
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              onChange={(page) => setFilters((current) => ({ ...current, page }))}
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
