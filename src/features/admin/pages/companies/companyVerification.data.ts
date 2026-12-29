export type CompanyStatus = 'pending' | 'flagged' | 'verified' | 'rejected';
export type CompanyTab = 'all' | 'pending' | 'verified' | 'rejected';

export interface CompanyApplication {
  id: string;
  name: string;
  domain: string;
  logoTint: string;
  submittedOn: string;
  documentCount: number;
  status: CompanyStatus;
}

export interface CompanyStats {
  total: number;
  verified: number;
  pending: number;
  rejected: number;
  flagged: number;
}

// Replace with API data once the endpoint exists.
export const COMPANY_STATS: CompanyStats = {
  total: 1284,
  verified: 1242,
  pending: 42,
  rejected: 18,
  flagged: 6,
};

export const COMPANY_APPLICATIONS: readonly CompanyApplication[] = [
  { id: 'orbit-systems', name: 'Orbit Systems', domain: 'orbit.com', logoTint: '#eeedff', submittedOn: 'Oct 31', documentCount: 3, status: 'pending' },
  { id: 'brightstack', name: 'BrightStack', domain: 'brightstack.io', logoTint: '#e8f0ff', submittedOn: 'Oct 30', documentCount: 4, status: 'pending' },
  { id: 'cloudnest', name: 'CloudNest', domain: 'cloudnest.ai', logoTint: '#e3f7f4', submittedOn: 'Oct 29', documentCount: 2, status: 'pending' },
  { id: 'pixelforge', name: 'PixelForge', domain: 'pixelforge.dev', logoTint: '#e6f7ee', submittedOn: 'Oct 28', documentCount: 3, status: 'pending' },
  { id: 'northstar-tech', name: 'Northstar Tech', domain: 'northstar.tech', logoTint: '#fdeaea', submittedOn: 'Oct 27', documentCount: 4, status: 'flagged' },
  { id: 'nexa-labs', name: 'Nexa Labs', domain: 'nexalabs.com', logoTint: '#e3f7f0', submittedOn: 'Oct 24', documentCount: 4, status: 'verified' },
];

export const STATUS_STYLES: Record<CompanyStatus, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'bg-[#fff4dc] text-[#b7791f]' },
  flagged: { label: 'Flagged', className: 'bg-[#fde8ec] text-[#d64558]' },
  verified: { label: 'Verified', className: 'bg-[#e3f8f1] text-[#15895f]' },
  rejected: { label: 'Rejected', className: 'bg-[#eef1f6] text-[#64748b]' },
};

export const filterCompaniesByTab = (
  companies: readonly CompanyApplication[],
  tab: CompanyTab,
  searchQuery = '',
): CompanyApplication[] => {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const byTab = (() => {
    switch (tab) {
      case 'pending':
        // Flagged companies still await a decision, so they stay in the pending tab.
        return companies.filter((c) => c.status === 'pending' || c.status === 'flagged');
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
      company.domain.toLowerCase().includes(normalizedQuery),
  );
};