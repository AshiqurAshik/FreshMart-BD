'use client';

import {
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

type PaginationProps = {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  onItemsPerPageChange: (value: number) => void;
};

export default function Pagination({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
  onItemsPerPageChange,
}: PaginationProps) {
  const startItem =
    totalItems === 0
      ? 0
      : (currentPage - 1) * itemsPerPage + 1;

  const endItem = Math.min(
    currentPage * itemsPerPage,
    totalItems
  );

  const startPage = Math.max(
    1,
    Math.min(currentPage - 2, totalPages - 4)
  );

  const endPage = Math.min(
    totalPages,
    startPage + 4
  );

  const pageNumbers = Array.from(
    { length: endPage - startPage + 1 },
    (_, index) => startPage + index
  );

  return (
    <div className="flex flex-col gap-5 border-t border-border-subtle px-5 py-5 sm:px-6 xl:flex-row xl:items-center xl:justify-between">
      {/* User count and rows per page */}
      <div className="flex flex-wrap items-center gap-4">
        <p className="text-sm text-text-secondary">
          Showing{' '}
          <span className="font-bold text-text-heading">
            {startItem}–{endItem}
          </span>{' '}
          of{' '}
          <span className="font-bold text-text-heading">
            {totalItems}
          </span>{' '}
          users
        </p>

        <div className="flex items-center gap-2">
          <label
            htmlFor="itemsPerPage"
            className="text-sm text-text-secondary"
          >
            Rows
          </label>

          <select
            id="itemsPerPage"
            value={itemsPerPage}
            onChange={(event) =>
              onItemsPerPageChange(
                Number(event.target.value)
              )
            }
            className="cursor-pointer rounded-xl border border-border-subtle bg-card-surface px-3 py-2 text-sm font-semibold text-text-heading outline-none transition focus:border-brand-teal focus:ring-2 focus:ring-soft-aqua"
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>

      {/* Pagination buttons */}
      <nav
        aria-label="User list pagination"
        className="flex flex-wrap items-center gap-1.5"
      >
        <button
          type="button"
          aria-label="Previous page"
          disabled={currentPage <= 1}
          onClick={() =>
            onPageChange(currentPage - 1)
          }
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-border-subtle bg-card-surface text-text-secondary transition hover:bg-soft-aqua hover:text-brand-teal disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft size={18} />
        </button>

        {pageNumbers.map((page) => (
          <button
            key={page}
            type="button"
            aria-label={`Page ${page}`}
            aria-current={
              page === currentPage
                ? 'page'
                : undefined
            }
            onClick={() => onPageChange(page)}
            className={`flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold transition ${
              currentPage === page
                ? 'bg-brand-teal text-white shadow-sm'
                : 'border border-border-subtle bg-card-surface text-text-secondary hover:bg-soft-aqua hover:text-brand-teal'
            }`}
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          aria-label="Next page"
          disabled={
            currentPage >= totalPages ||
            totalItems === 0
          }
          onClick={() =>
            onPageChange(currentPage + 1)
          }
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-border-subtle bg-card-surface text-text-secondary transition hover:bg-soft-aqua hover:text-brand-teal disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight size={18} />
        </button>
      </nav>
    </div>
  );
}