export interface CandidateExperience {
  id: string;
  companyName: string;
  jobRole: string;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
}

export interface SaveCandidateExperiencePayload {
  companyName: string;
  jobRole: string;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
}

export interface CandidateEducation {
  id: string;
  institute: string;
  course: string;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
}

export interface SaveCandidateEducationPayload {
  institute: string;
  course: string;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
}

export interface CandidateResumeSummary {
  id: string;
  fileName: string;
  fileSize: number;
  uploadedAt: string;
  isCurrent: boolean;
}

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
  skills?: string[];
  experiences?: CandidateExperience[];
  educations?: CandidateEducation[];
  resumes?: CandidateResumeSummary[];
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
  skills?: string[];
  profileImageUrl?: string | null;
}

export type UpdateCandidateProfilePayload =
  Partial<SaveCandidateProfilePayload>;

export interface CandidateProfileResponseData {
  profile: CandidateProfile | null;
}

export type CandidateProfileFieldErrorKey =
  | keyof CandidateProfileFormValues
  | 'skills';

export type CandidateProfileFieldErrors = Partial<
  Record<CandidateProfileFieldErrorKey, string>
>;

export type TimelineEntryFieldErrorKey =
  | 'companyName'
  | 'jobRole'
  | 'institute'
  | 'course'
  | 'startDate'
  | 'endDate';

export type TimelineEntryFieldErrors = Partial<
  Record<TimelineEntryFieldErrorKey, string>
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
  timelineFieldErrors: TimelineEntryFieldErrors;
  successMessage: string | null;
  activeRequestId: string | null;
  sessionGeneration: number;
}
