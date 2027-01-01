import {
  formatResumeDate,
  formatResumeSize,
} from '../constants/resume.constants';
import type { ResumeItem } from '../types/resume.types';

interface ResumeCardProps {
  resume: ResumeItem;
  isReplacing?: boolean;
  isActivating?: boolean;
  isDeleting?: boolean;
  isDownloading?: boolean;
  onSetPrimary: (resumeId: string) => void;
  onView: (resume: ResumeItem) => void;
  onReplace: (resume: ResumeItem) => void;
  onDelete: (resume: ResumeItem) => void;
}

const DocumentIcon = () => (
  <svg
    className="h-5 w-5"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M7 3.75h6.75L18.25 8.25v12a1.5 1.5 0 0 1-1.5 1.5H7a1.5 1.5 0 0 1-1.5-1.5V5.25a1.5 1.5 0 0 1 1.5-1.5Z"
    />
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M13.5 3.75V8.5h4.75M8.75 12.75h6.5M8.75 16h4.5"
    />
  </svg>
);

export const ResumeCard = ({
  resume,
  isReplacing = false,
  isActivating = false,
  isDeleting = false,
  isDownloading = false,
  onSetPrimary,
  onView,
  onReplace,
  onDelete,
}: ResumeCardProps) => {
  const isBusy = isReplacing || isActivating || isDeleting || isDownloading;
  const isInfected = resume.scanStatus === 'INFECTED';

  return (
    <article className="flex flex-col justify-between gap-3 overflow-hidden rounded-2xl border border-[#e6eaf3] bg-white px-4 py-4 transition-colors hover:border-[#d5dcf0] sm:px-5 md:flex-row md:items-center md:gap-4">
      <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f0eeff] text-[#5948ce] sm:h-12 sm:w-12">
          <DocumentIcon />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3
              title={resume.fileName}
              className="max-w-full truncate text-sm font-semibold text-[#101b35]"
            >
              {resume.fileName}
            </h3>
            {isInfected && (
              <span className="inline-flex shrink-0 items-center rounded-full bg-[#fef2f2] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#dc2626]">
                Blocked
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-[#64748b]">
            {formatResumeSize(resume.fileSize)} · Uploaded{' '}
            {formatResumeDate(resume.uploadedAt)}
          </p>
          <p className="mt-0.5 text-xs text-[#94a3b8]">
            {resume.isCurrent
              ? 'Primary resume'
              : isInfected
                ? 'Security scan flagged this file'
                : 'Saved version'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[#eef0f5] pt-3 md:shrink-0 md:justify-end md:border-t-0 md:pt-0">
        {resume.isCurrent && (
          <span className="inline-flex shrink-0 items-center rounded-full bg-[#e6f9f0] px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#0d8a53]">
            Primary
          </span>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {!resume.isCurrent && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onSetPrimary(resume.id)}
              className="cursor-pointer whitespace-nowrap py-1 text-xs font-semibold text-[#64748b] transition-colors hover:text-[#5948ce] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isActivating ? 'Setting…' : 'Set primary'}
            </button>
          )}

          <button
            type="button"
            disabled={isBusy || isInfected}
            onClick={() => onView(resume)}
            className="cursor-pointer whitespace-nowrap py-1 text-xs font-semibold text-[#5948ce] transition-colors hover:text-[#4636b2] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isDownloading ? 'Opening…' : 'View'}
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => onReplace(resume)}
            className="cursor-pointer whitespace-nowrap py-1 text-xs font-semibold text-[#5948ce] transition-colors hover:text-[#4636b2] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isReplacing ? 'Replacing…' : 'Replace'}
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => onDelete(resume)}
            className="cursor-pointer whitespace-nowrap py-1 text-xs font-semibold text-[#94a3b8] transition-colors hover:text-[#dc2626] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isDeleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </article>
  );
};
