import type { JobStatus } from '../types/job.types';

const STATUS_STYLES: Record<JobStatus, { label: string; className: string }> = {
  DRAFT: {
    label: 'Draft',
    className: 'bg-[#eef2ff] text-[#3730a3] border-[#c7d2fe]',
  },
  PUBLISHED: {
    label: 'Published',
    className: 'bg-[#ecfdf5] text-[#047857] border-[#a7f3d0]',
  },
  UNPUBLISHED: {
    label: 'Unpublished',
    className: 'bg-[#fffbeb] text-[#b45309] border-[#fde68a]',
  },
  CLOSED: {
    label: 'Closed',
    className: 'bg-[#f1f5f9] text-[#475569] border-[#cbd5e1]',
  },
};

interface JobStatusBadgeProps {
  status: JobStatus;
}

export const JobStatusBadge = ({ status }: JobStatusBadgeProps) => {
  const config = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${config.className}`}
    >
      {config.label}
    </span>
  );
};
