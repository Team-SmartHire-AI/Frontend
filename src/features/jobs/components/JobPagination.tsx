import type { JobPagination as JobPaginationData } from '../types/job.types';

interface JobPaginationProps {
  pagination: JobPaginationData;
  onPageChange: (page: number) => void;
}

export const JobPagination = ({
  pagination,
  onPageChange,
}: JobPaginationProps) => {
  const { page, limit, total, totalPages } = pagination;
  if (total === 0) return null;

  const startItem = (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <div className="flex flex-col justify-between gap-3 rounded-xl bg-[#ffffff] px-5 py-3.5 shadow-sm sm:flex-row sm:items-center">
      <p className="text-xs text-[#64748b]">
        Showing <span className="font-semibold text-[#101b35]">{startItem}</span>–
        <span className="font-semibold text-[#101b35]">{endItem}</span> of{' '}
        <span className="font-semibold text-[#101b35]">
          {total.toLocaleString()}
        </span>
      </p>

      <nav className="flex flex-wrap items-center gap-1.5" aria-label="Job pagination">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="cursor-pointer rounded-lg border border-[#dce1eb] bg-[#ffffff] px-3 py-1.5 text-xs font-medium text-[#101b35] transition-colors hover:bg-[#f3f5fa] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Previous
        </button>

        {pages.map((entry) => (
          <button
            key={entry}
            type="button"
            onClick={() => onPageChange(entry)}
            aria-current={entry === page ? 'page' : undefined}
            className={`min-w-8 cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              entry === page
                ? 'bg-[#5b4bd6] text-[#ffffff]'
                : 'border border-[#dce1eb] bg-[#ffffff] text-[#101b35] hover:bg-[#f3f5fa]'
            }`}
          >
            {entry}
          </button>
        ))}

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="cursor-pointer rounded-lg border border-[#dce1eb] bg-[#ffffff] px-3 py-1.5 text-xs font-medium text-[#101b35] transition-colors hover:bg-[#f3f5fa] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next
        </button>
      </nav>
    </div>
  );
};
