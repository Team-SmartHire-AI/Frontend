import type { AdminCompanyStatus } from '../../types/adminCompanies.types';

export const COMPANIES_PAGE_SIZE = 20;

const LOGO_TINTS = [
  '#eeedff',
  '#e8f0ff',
  '#e3f7f4',
  '#e6f7ee',
  '#fdeaea',
  '#e3f7f0',
] as const;

export const STATUS_STYLES: Record<
  AdminCompanyStatus,
  { label: string; className: string }
> = {
  pending: { label: 'Pending', className: 'bg-[#fff4dc] text-[#b7791f]' },
  flagged: { label: 'Flagged', className: 'bg-[#fde8ec] text-[#d64558]' },
  verified: { label: 'Verified', className: 'bg-[#e3f8f1] text-[#15895f]' },
  rejected: { label: 'Rejected', className: 'bg-[#eef1f6] text-[#64748b]' },
};

export const getCompanyTint = (name: string): string => {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return LOGO_TINTS[hash % LOGO_TINTS.length] ?? LOGO_TINTS[0];
};

export const formatCompanyDate = (dateIso: string): string => {
  const parsed = new Date(dateIso);
  if (Number.isNaN(parsed.getTime())) {
    return '—';
  }
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const getPaginationRange = (
  currentPage: number,
  totalPages: number,
): Array<number | 'ellipsis'> => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages: Array<number | 'ellipsis'> = [1];
  const windowStart = Math.max(2, currentPage - 1);
  const windowEnd = Math.min(totalPages - 1, currentPage + 1);

  if (windowStart > 2) {
    pages.push('ellipsis');
  }
  for (let page = windowStart; page <= windowEnd; page += 1) {
    pages.push(page);
  }
  if (windowEnd < totalPages - 1) {
    pages.push('ellipsis');
  }
  pages.push(totalPages);

  return pages;
};
