export interface CandidateProfile {
  id: string;
  name?: string;
  email?: string;
  headline?: string | null;
  phone?: string | null;
  location?: string | null;
  dateOfBirth?: string | null;
  portfolioUrl?: string | null;
  linkedinUrl?: string | null;
  githubUrl?: string | null;
  about?: string | null;
  profileImageUrl?: string | null;
}

export interface CandidateProfileFormValues {
  name: string;
  headline: string;
  phone: string;
  location: string;
  dateOfBirth: string;
  portfolioUrl: string;
  linkedinUrl: string;
  githubUrl: string;
  about: string;
}

export interface SaveCandidateProfilePayload {
  name?: string;
  headline?: string | null;
  phone?: string | null;
  location?: string | null;
  dateOfBirth?: string | null;
  portfolioUrl?: string | null;
  linkedinUrl?: string | null;
  githubUrl?: string | null;
  about?: string | null;
  profileImageUrl?: string | null;
}

export type UpdateCandidateProfilePayload =
  Partial<SaveCandidateProfilePayload>;

export interface CandidateProfileResponseData {
  profile: CandidateProfile | null;
}

export type CandidateProfileFieldErrorKey = keyof CandidateProfileFormValues;

export type CandidateProfileFieldErrors = Partial<
  Record<CandidateProfileFieldErrorKey, string>
>;

export interface CandidateProfileState {
  profile: CandidateProfile | null;
  ownerUserId: string | null;
  verified: boolean;
  unavailable: boolean;
  loading: boolean;
  saving: boolean;
  error: string | null;
  saveError: string | null;
  fieldErrors: CandidateProfileFieldErrors;
  successMessage: string | null;
  activeRequestId: string | null;
  sessionGeneration: number;
}
