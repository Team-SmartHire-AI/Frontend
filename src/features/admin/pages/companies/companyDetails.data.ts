import type { AdminCompany, AdminCompanyStats } from '../../types/adminCompanies.types';

export type SubscriptionStatus = 'active' | 'none';

export const SUBSCRIPTION_STYLES: Record<
  SubscriptionStatus,
  { label: string; className: string }
> = {
  active: { label: 'Active', className: 'bg-[#e3f8f1] text-[#15895f]' },
  none: { label: 'Not configured', className: 'bg-[#eef1f6] text-[#64748b]' },
};

export const buildCompanyDetailsPath = (companyId: string): string =>
  `/admin/companies/${encodeURIComponent(companyId)}`;

export const buildCompanyJobsPath = (companyId: string): string =>
  `/admin/companies/${encodeURIComponent(companyId)}/jobs`;

export const recomputeCompanyStats = (
  companies: readonly AdminCompany[],
): AdminCompanyStats => {
  const stats: AdminCompanyStats = {
    total: companies.length,
    verified: 0,
    pending: 0,
    rejected: 0,
    flagged: 0,
  };

  for (const company of companies) {
    if (company.status === 'verified') {
      stats.verified += 1;
    } else if (company.status === 'rejected') {
      stats.rejected += 1;
    } else if (company.status === 'flagged') {
      stats.flagged += 1;
      stats.pending += 1;
    } else {
      stats.pending += 1;
    }
  }

  return stats;
};
