import { ChevronLeftIcon, ChevronRightIcon } from './Icons.jsx';

export default function Pagination({
  page,
  totalPages,
  onChange,
  pageSize,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50],
}) {
  if (!pageSize && (!totalPages || totalPages <= 1)) return null;

  return (
    <nav className="pagination" aria-label="Pagination">
      {pageSize && onPageSizeChange ? (
        <label className="pagination-page-size">
          <span>Rows per page</span>
          <select
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
            aria-label="Rows per page"
          >
            {pageSizeOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <span />
      )}

      {totalPages > 1 && (
        <div className="pagination-controls">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onChange(page - 1)}
            disabled={page <= 1}
          >
            <ChevronLeftIcon size={15} />
            Previous
          </button>
          <span className="pagination-info">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onChange(page + 1)}
            disabled={page >= totalPages}
          >
            Next
            <ChevronRightIcon size={15} />
          </button>
        </div>
      )}
    </nav>
  );
}
