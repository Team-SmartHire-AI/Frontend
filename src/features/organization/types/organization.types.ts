export interface OrganizationProfile {
  id: string;
  name: string;
  shortDescription: string;
  about: string;
  bannerUrl?: string | null;
  logoUrl?: string | null;
  location: string;
  industry: string;
  employeeCount?: number | null;
  websiteUrl?: string | null;
  tags: string[];
}

export interface OrganizationProfileFormValues {
  name: string;
  shortDescription: string;
  location: string;
  industry: string;
  employeeCount: string;
  websiteUrl: string;
  tags: string[];
  about: string;
}

export interface SaveOrganizationProfilePayload {
  name: string;
  shortDescription: string;
  location: string;
  industry: string;
  employeeCount?: number | null;
  websiteUrl?: string | null;
  tags?: string[];
  about: string;
  bannerUrl?: string | null;
  logoUrl?: string | null;
}

export type UpdateOrganizationProfilePayload =
  Partial<SaveOrganizationProfilePayload>;

export interface OrganizationProfileResponseData {
  profile: OrganizationProfile | null;
}

export type OrganizationProfileFieldErrorKey =
  | keyof OrganizationProfileFormValues
  | 'tagInput';

export type OrganizationProfileFieldErrors = Partial<
  Record<OrganizationProfileFieldErrorKey, string>
>;

export interface OrganizationProfileState {
  profile: OrganizationProfile | null;
  ownerUserId: string | null;
  verified: boolean;
  unavailable: boolean;
  loading: boolean;
  saving: boolean;
  error: string | null;
  saveError: string | null;
  fieldErrors: OrganizationProfileFieldErrors;
  successMessage: string | null;
  activeRequestId: string | null;
  sessionGeneration: number;
}
