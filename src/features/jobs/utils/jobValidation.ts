import { isAxiosError } from 'axios';
import { isNormalizedApiError } from '../../../services/api/interceptors/response.interceptor';
import type { ApiErrorResponse } from '../../../types/api.types';
import type {
  Job,
  JobFieldErrorKey,
  JobFieldErrors,
  JobFormValues,
  JobPayload,
  JobSkillGroup,
} from '../types/job.types';

const KNOWN_FIELDS = new Set<JobFieldErrorKey>([
  'title',
  'description',
  'responsibilities',
  'requiredSkills',
  'preferredSkills',
  'minExperience',
  'maxExperience',
  'educationalQualifications',
]);

export const JOB_FIELD_LABELS: Record<JobFieldErrorKey, string> = {
  title: 'Job title',
  description: 'Job description',
  responsibilities: 'Responsibilities',
  requiredSkills: 'Required skills',
  preferredSkills: 'Preferred skills',
  minExperience: 'Minimum experience',
  maxExperience: 'Maximum experience',
  educationalQualifications: 'Educational qualifications',
};

export function normalizeSkill(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function createEmptyJobFormValues(): JobFormValues {
  return {
    title: '',
    description: '',
    responsibilities: [],
    requiredSkills: [],
    preferredSkills: [],
    minExperience: '',
    maxExperience: '',
    educationalQualifications: [],
  };
}

export function jobToFormValues(job: Job): JobFormValues {
  return {
    title: job.title ?? '',
    description: job.description ?? '',
    responsibilities: [...(job.responsibilities ?? [])],
    requiredSkills: [...(job.requiredSkills ?? [])],
    preferredSkills: [...(job.preferredSkills ?? [])],
    minExperience:
      job.minExperience !== undefined ? String(job.minExperience) : '',
    maxExperience:
      job.maxExperience !== undefined ? String(job.maxExperience) : '',
    educationalQualifications: [...(job.educationalQualifications ?? [])],
  };
}

export function validateSkillAddition(
  rawSkill: string,
  targetGroup: JobSkillGroup,
  requiredSkills: string[],
  preferredSkills: string[],
): string | null {
  const normalized = normalizeSkill(rawSkill);
  if (!normalized) {
    return 'Skill name cannot be blank.';
  }

  const key = normalized.toLowerCase();
  const inRequired = requiredSkills.some(
    (skill) => normalizeSkill(skill).toLowerCase() === key,
  );
  const inPreferred = preferredSkills.some(
    (skill) => normalizeSkill(skill).toLowerCase() === key,
  );

  if (inRequired || inPreferred) {
    const locationLabel =
      inRequired && targetGroup === 'preferredSkills'
        ? 'required skills'
        : inPreferred && targetGroup === 'requiredSkills'
          ? 'preferred skills'
          : 'this group';
    return `"${normalized}" is already added in ${locationLabel}. Skills must be unique across both groups.`;
  }

  return null;
}

function parseExperience(
  raw: string,
): { value?: number; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { value: undefined };

  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric)) {
    return { error: 'Enter a valid number of years.' };
  }
  if (numeric < 0) {
    return { error: 'Experience cannot be negative.' };
  }
  return { value: numeric };
}

export function validateJobForm(
  values: JobFormValues,
  mode: 'draft' | 'publish',
): JobFieldErrors {
  const errors: JobFieldErrors = {};

  const minParsed = parseExperience(values.minExperience);
  const maxParsed = parseExperience(values.maxExperience);

  if (minParsed.error) {
    errors.minExperience = minParsed.error;
  }
  if (maxParsed.error) {
    errors.maxExperience = maxParsed.error;
  }
  if (
    minParsed.value !== undefined &&
    maxParsed.value !== undefined &&
    minParsed.value > maxParsed.value
  ) {
    errors.maxExperience =
      'Maximum experience must be greater than or equal to minimum experience.';
  }

  const seenSkills = new Set<string>();
  for (const group of ['requiredSkills', 'preferredSkills'] as const) {
    for (const skill of values[group]) {
      const normalized = normalizeSkill(skill);
      const key = normalized.toLowerCase();
      if (!key) {
        errors[group] = 'Skill names cannot be blank.';
        break;
      }
      if (seenSkills.has(key)) {
        errors[group] =
          `Skill "${normalized}" may only appear once across both skill groups.`;
        break;
      }
      seenSkills.add(key);
    }
  }

  if (values.educationalQualifications.some((item) => !item.trim())) {
    errors.educationalQualifications =
      'Educational qualifications cannot contain blank entries.';
  }

  if (mode === 'publish') {
    if (!values.title.trim()) {
      errors.title = 'Job title is required to publish.';
    }
    if (!values.description.trim()) {
      errors.description = 'Job description is required to publish.';
    }
    if (!values.responsibilities.some((item) => item.trim())) {
      errors.responsibilities =
        'Add at least one responsibility before publishing.';
    }
    if (!values.requiredSkills.some((skill) => normalizeSkill(skill))) {
      errors.requiredSkills =
        'Add at least one required skill before publishing.';
    }
  }

  return errors;
}

function areStringArraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((value, index) => value === b[index]);
}

function normalizeList(items: string[]): string[] {
  return items.map((item) => item.trim());
}

export function buildCreateJobPayload(values: JobFormValues): JobPayload {
  const payload: JobPayload = {};

  if (values.title.trim()) {
    payload.title = values.title.trim();
  }
  if (values.description.trim()) {
    payload.description = values.description.trim();
  }

  const responsibilities = normalizeList(values.responsibilities).filter(Boolean);
  if (responsibilities.length > 0) {
    payload.responsibilities = responsibilities;
  }

  const requiredSkills = values.requiredSkills.map(normalizeSkill).filter(Boolean);
  if (requiredSkills.length > 0) {
    payload.requiredSkills = requiredSkills;
  }

  const preferredSkills = values.preferredSkills.map(normalizeSkill).filter(Boolean);
  if (preferredSkills.length > 0) {
    payload.preferredSkills = preferredSkills;
  }

  const minParsed = parseExperience(values.minExperience);
  if (minParsed.value !== undefined) {
    payload.minExperience = minParsed.value;
  }

  const maxParsed = parseExperience(values.maxExperience);
  if (maxParsed.value !== undefined) {
    payload.maxExperience = maxParsed.value;
  }

  const qualifications = normalizeList(values.educationalQualifications).filter(
    Boolean,
  );
  if (qualifications.length > 0) {
    payload.educationalQualifications = qualifications;
  }

  return payload;
}

export function buildJobPatch(
  initial: Job,
  values: JobFormValues,
): JobPayload {
  const patch: JobPayload = {};
  const nextTitle = values.title.trim();
  if (nextTitle !== (initial.title ?? '')) {
    patch.title = nextTitle;
  }

  const nextDescription = values.description.trim();
  if (nextDescription !== (initial.description ?? '')) {
    patch.description = nextDescription;
  }

  const nextResponsibilities = normalizeList(values.responsibilities).filter(
    Boolean,
  );
  if (!areStringArraysEqual(nextResponsibilities, initial.responsibilities ?? [])) {
    patch.responsibilities = nextResponsibilities;
  }

  const nextRequiredSkills = values.requiredSkills
    .map(normalizeSkill)
    .filter(Boolean);
  if (!areStringArraysEqual(nextRequiredSkills, initial.requiredSkills ?? [])) {
    patch.requiredSkills = nextRequiredSkills;
  }

  const nextPreferredSkills = values.preferredSkills
    .map(normalizeSkill)
    .filter(Boolean);
  if (!areStringArraysEqual(nextPreferredSkills, initial.preferredSkills ?? [])) {
    patch.preferredSkills = nextPreferredSkills;
  }

  const minParsed = parseExperience(values.minExperience);
  if (minParsed.value !== undefined && minParsed.value !== initial.minExperience) {
    patch.minExperience = minParsed.value;
  }

  const maxParsed = parseExperience(values.maxExperience);
  if (maxParsed.value !== undefined && maxParsed.value !== initial.maxExperience) {
    patch.maxExperience = maxParsed.value;
  }

  const nextQualifications = normalizeList(
    values.educationalQualifications,
  ).filter(Boolean);
  if (
    !areStringArraysEqual(
      nextQualifications,
      initial.educationalQualifications ?? [],
    )
  ) {
    patch.educationalQualifications = nextQualifications;
  }

  return patch;
}

export interface MappedJobApiError {
  message: string;
  fieldErrors: JobFieldErrors;
  status?: number;
  isCancelled: boolean;
}

function getFieldKey(rawPath?: string): JobFieldErrorKey | null {
  if (!rawPath) return null;
  const root = rawPath.split('.')[0];
  if (KNOWN_FIELDS.has(root as JobFieldErrorKey)) {
    return root as JobFieldErrorKey;
  }
  return null;
}

export function mapApiJobErrors(
  error: unknown,
  fallbackMessage = 'Something went wrong. Please try again.',
): MappedJobApiError {
  if (isNormalizedApiError(error)) {
    const apiError = error.data;
    const fieldErrors: JobFieldErrors = {};

    if (Array.isArray(apiError?.error?.details)) {
      for (const detail of apiError.error.details) {
        const key = getFieldKey(detail.path);
        if (key && !fieldErrors[key] && typeof detail.message === 'string') {
          fieldErrors[key] = detail.message;
        }
      }
    }

    return {
      message: apiError?.message || error.message || fallbackMessage,
      fieldErrors,
      status: error.status,
      isCancelled: error.isCancelled,
    };
  }

  if (isAxiosError<ApiErrorResponse>(error)) {
    const apiError = error.response?.data;
    const fieldErrors: JobFieldErrors = {};

    if (Array.isArray(apiError?.error?.details)) {
      for (const detail of apiError.error.details) {
        const key = getFieldKey(detail.path);
        if (key && !fieldErrors[key] && typeof detail.message === 'string') {
          fieldErrors[key] = detail.message;
        }
      }
    }

    return {
      message: apiError?.message || error.message || fallbackMessage,
      fieldErrors,
      status: error.response?.status,
      isCancelled: error.code === 'ERR_CANCELED',
    };
  }

  if (error instanceof Error) {
    return {
      message: error.message || fallbackMessage,
      fieldErrors: {},
      isCancelled: false,
    };
  }

  return {
    message: fallbackMessage,
    fieldErrors: {},
    isCancelled: false,
  };
}
