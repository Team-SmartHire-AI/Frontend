export const JOB_STATUSES = [
  'DRAFT',
  'PUBLISHED',
  'UNPUBLISHED',
  'CLOSED',
] as const;

export type JobStatus = (typeof JOB_STATUSES)[number];

export interface Job {
  id: string;
  recruiterId: string;
  status: JobStatus;
  title?: string;
  description?: string;
  responsibilities: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  minExperience?: number;
  maxExperience?: number;
  educationalQualifications: string[];
  createdAt: string;
  updatedAt: string;
}

export interface JobSummary {
  id: string;
  title?: string;
  status: JobStatus;
  createdAt: string;
  updatedAt: string;
}

export interface JobPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface JobListResponseData {
  jobs: JobSummary[];
  pagination: JobPagination;
}

export interface JobListParams {
  status?: JobStatus;
  search?: string;
  page?: number;
  limit?: number;
}

export interface JobPayload {
  title?: string;
  description?: string;
  responsibilities?: string[];
  requiredSkills?: string[];
  preferredSkills?: string[];
  minExperience?: number;
  maxExperience?: number;
  educationalQualifications?: string[];
}

export interface JobFormValues {
  title: string;
  description: string;
  responsibilities: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  minExperience: string;
  maxExperience: string;
  educationalQualifications: string[];
}

export type JobFieldErrorKey = keyof JobFormValues;

export type JobFieldErrors = Partial<Record<JobFieldErrorKey, string>>;

export type JobSkillGroup = 'requiredSkills' | 'preferredSkills';

export type JobLifecycleAction = 'publish' | 'unpublish' | 'close';
