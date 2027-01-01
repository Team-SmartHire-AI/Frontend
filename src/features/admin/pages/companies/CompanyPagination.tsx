import { getPaginationRange } from './companyVerification.data';

interface CompanyPaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  startItem: number;
  endItem: number;
  onPageChange: (page: number) => void;
}

export const CompanyPagination = ({
  currentPage,
  totalPages,
  totalItems,
  startItem,
  endItem,
  onPageChange,
}: CompanyPaginationProps) => {
  if (totalItems === 0) {
    return null;
  }

  const pageRange = getPaginationRange(currentPage, totalPages);

  return (
    <div className="flex flex-col justify-between gap-3 rounded-xl bg-[#ffffff] px-5 py-3.5 shadow-sm sm:flex-row sm:items-center">
      <p className="text-xs text-[#64748b]">
        Showing <span className="font-semibold text-[#101b35]">{startItem}</span>–
        <span className="font-semibold text-[#101b35]">{endItem}</span> of{' '}
        <span className="font-semibold text-[#101b35]">
          {totalItems.toLocaleString()}
        </span>
      </p>

      <nav className="flex flex-wrap items-center gap-1.5" aria-label="Company pagination">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="cursor-pointer rounded-lg border border-[#dce1eb] bg-[#ffffff] px-3 py-1.5 text-xs font-medium text-[#101b35] transition-colors hover:bg-[#f3f5fa] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Previous
        </button>

        {pageRange.map((entry, index) =>
          entry === 'ellipsis' ? (
            <span
              key={`ellipsis-${index}`}
              className="px-2 text-xs text-[#64748b]"
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              onClick={() => onPageChange(entry)}
              aria-current={entry === currentPage ? 'page' : undefined}
              className={`min-w-8 cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                entry === currentPage
                  ? 'bg-[#5b4bd6] text-[#ffffff]'
                  : 'border border-[#dce1eb] bg-[#ffffff] text-[#101b35] hover:bg-[#f3f5fa]'
              }`}
            >
              {entry}
            </button>
          ),
        )}

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="cursor-pointer rounded-lg border border-[#dce1eb] bg-[#ffffff] px-3 py-1.5 text-xs font-medium text-[#101b35] transition-colors hover:bg-[#f3f5fa] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next
        </button>
      </nav>
    </div>
  );
};
