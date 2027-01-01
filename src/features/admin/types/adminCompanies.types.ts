export type AdminCompanyStatus = 'pending' | 'flagged' | 'verified' | 'rejected';
export type AdminCompanyTab = 'all' | 'pending' | 'verified' | 'rejected';

export interface AdminCompanyOwner {
  id: string;
  name: string;
  email: string;
}

export interface AdminCompany {
  id: string;
  organizationId?: string | null;
  name: string;
  email: string;
  domain: string;
  website?: string | null;
  description?: string | null;
  shortDescription?: string | null;
  location?: string | null;
  industry?: string | null;
  employeeCount?: number | null;
  tags?: string[];
  logoUrl?: string | null;
  bannerUrl?: string | null;
  owner?: AdminCompanyOwner;
  accountStatus: string;
  organizationStatus?: string | null;
  status: AdminCompanyStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCompanyStats {
  total: number;
  verified: number;
  pending: number;
  rejected: number;
  flagged: number;
}

export interface AdminCompaniesPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminCompaniesQueryParams {
  tab?: AdminCompanyTab;
  search?: string;
  page?: number;
  limit?: number;
}

export interface AdminCompaniesResponseData {
  companies: AdminCompany[];
  stats: AdminCompanyStats;
  pagination: AdminCompaniesPagination;
}

export interface AdminCompaniesState {
  companies: AdminCompany[];
  stats: AdminCompanyStats;
  pagination: AdminCompaniesPagination;
  loading: boolean;
  unavailable: boolean;
  error: string | null;
}
