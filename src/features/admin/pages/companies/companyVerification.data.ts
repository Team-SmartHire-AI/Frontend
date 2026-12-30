import type {
  AdminCompany,
  AdminCompanyStatus,
  AdminCompanyTab,
} from '../../types/adminCompanies.types';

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

export const COMPANIES_PAGE_SIZE = 20;

export interface PaginatedCompaniesResult {
  items: AdminCompany[];
  currentPage: number;
  totalPages: number;
  totalItems: number;
  startItem: number;
  endItem: number;
}

export const paginateCompanies = (
  companies: readonly AdminCompany[],
  page: number,
  pageSize = COMPANIES_PAGE_SIZE,
): PaginatedCompaniesResult => {
  const totalItems = companies.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const items = companies.slice(startIndex, startIndex + pageSize);

  return {
    items,
    currentPage,
    totalPages,
    totalItems,
    startItem: totalItems === 0 ? 0 : startIndex + 1,
    endItem: startIndex + items.length,
  };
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

export const filterCompaniesByTab = (
  companies: readonly AdminCompany[],
  tab: AdminCompanyTab,
  searchQuery = '',
): AdminCompany[] => {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const byTab = (() => {
    switch (tab) {
      case 'pending':
        // Flagged companies still await a decision, so they stay in the pending tab.
        return companies.filter(
          (c) => c.status === 'pending' || c.status === 'flagged',
        );
      case 'verified':
        return companies.filter((c) => c.status === 'verified');
      case 'rejected':
        return companies.filter((c) => c.status === 'rejected');
      default:
        return [...companies];
    }
  })();

  if (!normalizedQuery) {
    return byTab;
  }

  return byTab.filter(
    (company) =>
      company.name.toLowerCase().includes(normalizedQuery) ||
      company.email.toLowerCase().includes(normalizedQuery) ||
      company.domain.toLowerCase().includes(normalizedQuery),
  );
};
