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

export interface AdminCompaniesResponseData {
  companies: AdminCompany[];
  stats: AdminCompanyStats;
}

export interface AdminCompaniesState {
  companies: AdminCompany[];
  stats: AdminCompanyStats;
  loading: boolean;
  unavailable: boolean;
  error: string | null;
}
