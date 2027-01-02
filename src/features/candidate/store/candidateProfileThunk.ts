import { createAsyncThunk } from '@reduxjs/toolkit';
import { isAxiosError } from 'axios';
import { isAccessDenied } from '../../../services/api/refresh';
import { sessionSignal } from '../../../services/api/session';
import type { NormalizedApiError } from '../../../services/api/types/axios.types';
import type { ApiErrorResponse } from '../../../types/api.types';
import type { AuthUser } from '../../auth/types/auth.types';
import { logout, updateAuthUserName } from '../../auth/store/authSlice';
import {
  candidateProfileService,
  unwrapCandidateProfile,
} from '../services/candidateProfile.service';
import type {
  CandidateEducation,
  CandidateExperience,
  CandidateProfile,
  CandidateProfileFieldErrorKey,
  CandidateProfileFieldErrors,
  CandidateProfileState,
  SaveCandidateEducationPayload,
  SaveCandidateExperiencePayload,
  SaveCandidateProfilePayload,
  TimelineEntryFieldErrorKey,
  TimelineEntryFieldErrors,
  UpdateCandidateProfilePayload,
} from '../types/candidateProfile.types';

export interface CandidateProfileThunkError {
  message: string;
  kind: 'denied' | 'unavailable' | 'validation' | 'cancelled';
  fieldErrors?: CandidateProfileFieldErrors;
  timelineFieldErrors?: TimelineEntryFieldErrors;
}

export interface CandidateProfileSuccessResult {
  profile: CandidateProfile | null;
  message: string | null;
  ownerUserId: string | null;
  sessionGeneration: number;
}

export interface CandidateExperienceSuccessResult {
  experience: CandidateExperience;
  message: string;
  ownerUserId: string | null;
  sessionGeneration: number;
}

export interface CandidateEducationSuccessResult {
  education: CandidateEducation;
  message: string;
  ownerUserId: string | null;
  sessionGeneration: number;
}

export interface CandidateTimelineDeleteResult {
  id: string;
  message: string;
  ownerUserId: string | null;
  sessionGeneration: number;
}

interface ThunkRootState {
  auth: { user: AuthUser | null };
  candidateProfile: CandidateProfileState;
}

const KNOWN_FORM_FIELDS = new Set<CandidateProfileFieldErrorKey>([
  'name',
  'headline',
  'phone',
  'location',
  'dateOfBirth',
  'portfolioUrl',
  'linkedinUrl',
  'githubUrl',
  'about',
  'skills',
]);

const KNOWN_TIMELINE_FIELDS = new Set<TimelineEntryFieldErrorKey>([
  'companyName',
  'jobRole',
  'institute',
  'course',
  'startDate',
  'endDate',
]);

function combineAbortSignals(
  thunkSignal: AbortSignal,
  activeSessionSignal: AbortSignal,
): AbortSignal {
  if (typeof AbortSignal.any === 'function') {
    return AbortSignal.any([thunkSignal, activeSessionSignal]);
  }

  const controller = new AbortController();
  const abort = () => controller.abort();
  if (thunkSignal.aborted || activeSessionSignal.aborted) {
    controller.abort();
    return controller.signal;
  }
  thunkSignal.addEventListener('abort', abort, { once: true });
  activeSessionSignal.addEventListener('abort', abort, { once: true });
  return controller.signal;
}

function isNormalizedApiError(error: unknown): error is NormalizedApiError {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const candidate = error as Partial<NormalizedApiError>;
  return (
    typeof candidate.kind === 'string' &&
    typeof candidate.message === 'string' &&
    typeof candidate.isCancelled === 'boolean'
  );
}

function isCancelledRequest(
  error: unknown,
  combinedSignal: AbortSignal,
): boolean {
  if (combinedSignal.aborted) return true;
  if (isNormalizedApiError(error) && error.isCancelled) return true;
  if (isAxiosError(error) && error.code === 'ERR_CANCELED') return true;
  return false;
}

function isNotFoundError(error: unknown): boolean {
  if (isNormalizedApiError(error)) {
    return error.status === 404;
  }
  if (isAxiosError(error)) {
    return error.response?.status === 404;
  }
  return false;
}

function normalizeFieldKey(
  rawPath?: string,
): CandidateProfileFieldErrorKey | null {
  if (!rawPath) return null;
  const withoutLocation = rawPath.replace(/^body\./, '');
  const rootKey = withoutLocation.split('.')[0];
  if (KNOWN_FORM_FIELDS.has(rootKey as CandidateProfileFieldErrorKey)) {
    return rootKey as CandidateProfileFieldErrorKey;
  }
  return null;
}

function extractTimelineFieldErrors(error: unknown): TimelineEntryFieldErrors {
  const apiError = getApiErrorData(error);
  const fieldErrors: TimelineEntryFieldErrors = {};

  if (Array.isArray(apiError?.error?.details)) {
    for (const detail of apiError.error.details) {
      const rawPath =
        detail.path ?? (detail as { field?: string }).field;
      if (!rawPath) continue;
      const rootKey = rawPath.replace(/^body\./, '').split('.')[0];
      if (
        KNOWN_TIMELINE_FIELDS.has(rootKey as TimelineEntryFieldErrorKey) &&
        !fieldErrors[rootKey as TimelineEntryFieldErrorKey] &&
        typeof detail.message === 'string'
      ) {
        fieldErrors[rootKey as TimelineEntryFieldErrorKey] = detail.message;
      }
    }
  }

  return fieldErrors;
}

function getApiErrorData(error: unknown): ApiErrorResponse | undefined {
  if (isNormalizedApiError(error)) {
    return error.data;
  }
  if (isAxiosError<ApiErrorResponse>(error)) {
    return error.response?.data;
  }
  return undefined;
}

function extractFieldErrors(error: unknown): CandidateProfileFieldErrors {
  const apiError = getApiErrorData(error);
  const fieldErrors: CandidateProfileFieldErrors = {};

  if (Array.isArray(apiError?.error?.details)) {
    for (const detail of apiError.error.details) {
      const rawPath =
        detail.path ?? (detail as { field?: string }).field;
      const key = normalizeFieldKey(rawPath);
      if (key && !fieldErrors[key] && typeof detail.message === 'string') {
        fieldErrors[key] = detail.message;
      }
    }
  }

  if (apiError?.errors && typeof apiError.errors === 'object') {
    for (const [rawKey, messages] of Object.entries(apiError.errors)) {
      const key = normalizeFieldKey(rawKey);
      if (key && !fieldErrors[key] && Array.isArray(messages) && messages[0]) {
        fieldErrors[key] = messages[0];
      }
    }
  }

  return fieldErrors;
}

function extractValidationDetailMessage(
  apiError?: ApiErrorResponse,
): string | null {
  const details = apiError?.error?.details;
  if (
    Array.isArray(details) &&
    details.length > 0 &&
    typeof details[0]?.message === 'string'
  ) {
    return details[0].message;
  }
  return null;
}

function extractErrorMessage(error: unknown, fallbackMessage: string): string {
  if (isNormalizedApiError(error)) {
    return (
      extractValidationDetailMessage(error.data) ??
      error.data?.message ??
      error.message ??
      fallbackMessage
    );
  }

  if (isAxiosError<ApiErrorResponse>(error)) {
    const apiError = error.response?.data;
    return (
      extractValidationDetailMessage(apiError) ??
      apiError?.message ??
      error.message ??
      fallbackMessage
    );
  }

  return fallbackMessage;
}

export const fetchCandidateProfileThunk = createAsyncThunk<
  CandidateProfileSuccessResult,
  void,
  { state: ThunkRootState; rejectValue: CandidateProfileThunkError }
>(
  'candidateProfile/fetch',
  async (_, { dispatch, getState, rejectWithValue, signal }) => {
    const initialGeneration = getState().candidateProfile.sessionGeneration;
    const ownerUserId = getState().auth.user?.id ?? null;
    const activeSessionSignal = sessionSignal();
    const requestSignal = combineAbortSignals(signal, activeSessionSignal);

    try {
      const response = await candidateProfileService.getProfile(requestSignal);
      if (
        requestSignal.aborted ||
        getState().candidateProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({
          message: 'Session changed.',
          kind: 'cancelled',
        });
      }

      return {
        profile: unwrapCandidateProfile(response.data),
        message: response.message ?? null,
        ownerUserId,
        sessionGeneration: initialGeneration,
      };
    } catch (error) {
      if (
        isCancelledRequest(error, requestSignal) ||
        getState().candidateProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({
          message: 'Request cancelled.',
          kind: 'cancelled',
        });
      }

      if (isNotFoundError(error)) {
        return {
          profile: null,
          message: null,
          ownerUserId,
          sessionGeneration: initialGeneration,
        };
      }

      if (isAccessDenied(error)) {
        dispatch(logout());
        return rejectWithValue({
          message: extractErrorMessage(error, 'Candidate access denied.'),
          kind: 'denied',
        });
      }

      return rejectWithValue({
        message: extractErrorMessage(
          error,
          'Unable to load candidate profile. Check your connection and try again.',
        ),
        kind: 'unavailable',
      });
    }
  },
);

export const createCandidateProfileThunk = createAsyncThunk<
  CandidateProfileSuccessResult,
  SaveCandidateProfilePayload,
  { state: ThunkRootState; rejectValue: CandidateProfileThunkError }
>(
  'candidateProfile/create',
  async (payload, { dispatch, getState, rejectWithValue, signal }) => {
    const initialGeneration = getState().candidateProfile.sessionGeneration;
    const ownerUserId = getState().auth.user?.id ?? null;
    const activeSessionSignal = sessionSignal();
    const requestSignal = combineAbortSignals(signal, activeSessionSignal);

    try {
      const response = await candidateProfileService.createProfile(
        payload,
        requestSignal,
      );
      if (
        requestSignal.aborted ||
        getState().candidateProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({
          message: 'Session changed.',
          kind: 'cancelled',
        });
      }

      const profile = unwrapCandidateProfile(response.data);
      const nextName = profile?.name ?? payload.name;
      if (nextName) {
        dispatch(updateAuthUserName(nextName));
      }

      return {
        profile,
        message: response.message ?? 'Candidate profile created successfully.',
        ownerUserId,
        sessionGeneration: initialGeneration,
      };
    } catch (error) {
      if (
        isCancelledRequest(error, requestSignal) ||
        getState().candidateProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({
          message: 'Request cancelled.',
          kind: 'cancelled',
        });
      }

      if (isAccessDenied(error)) {
        dispatch(logout());
        return rejectWithValue({
          message: extractErrorMessage(error, 'Candidate access denied.'),
          kind: 'denied',
        });
      }

      return rejectWithValue({
        message: extractErrorMessage(
          error,
          'Failed to create candidate profile.',
        ),
        kind: 'validation',
        fieldErrors: extractFieldErrors(error),
      });
    }
  },
);

export const updateCandidateProfileThunk = createAsyncThunk<
  CandidateProfileSuccessResult,
  UpdateCandidateProfilePayload,
  { state: ThunkRootState; rejectValue: CandidateProfileThunkError }
>(
  'candidateProfile/update',
  async (payload, { dispatch, getState, rejectWithValue, signal }) => {
    const initialGeneration = getState().candidateProfile.sessionGeneration;
    const ownerUserId = getState().auth.user?.id ?? null;
    const activeSessionSignal = sessionSignal();
    const requestSignal = combineAbortSignals(signal, activeSessionSignal);

    try {
      const response = await candidateProfileService.updateProfile(
        payload,
        requestSignal,
      );
      if (
        requestSignal.aborted ||
        getState().candidateProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({
          message: 'Session changed.',
          kind: 'cancelled',
        });
      }

      const profile = unwrapCandidateProfile(response.data);
      const nextName = profile?.name ?? payload.name;
      if (nextName) {
        dispatch(updateAuthUserName(nextName));
      }

      return {
        profile,
        message: response.message ?? 'Candidate profile updated successfully.',
        ownerUserId,
        sessionGeneration: initialGeneration,
      };
    } catch (error) {
      if (
        isCancelledRequest(error, requestSignal) ||
        getState().candidateProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({
          message: 'Request cancelled.',
          kind: 'cancelled',
        });
      }

      if (isAccessDenied(error)) {
        dispatch(logout());
        return rejectWithValue({
          message: extractErrorMessage(error, 'Candidate access denied.'),
          kind: 'denied',
        });
      }

      return rejectWithValue({
        message: extractErrorMessage(
          error,
          'Failed to update candidate profile.',
        ),
        kind: 'validation',
        fieldErrors: extractFieldErrors(error),
      });
    }
  },
);

export const addExperienceThunk = createAsyncThunk<
  CandidateExperienceSuccessResult,
  SaveCandidateExperiencePayload,
  { state: ThunkRootState; rejectValue: CandidateProfileThunkError }
>(
  'candidateProfile/addExperience',
  async (payload, { dispatch, getState, rejectWithValue, signal }) => {
    const initialGeneration = getState().candidateProfile.sessionGeneration;
    const ownerUserId = getState().auth.user?.id ?? null;
    const requestSignal = combineAbortSignals(signal, sessionSignal());

    try {
      const response = await candidateProfileService.addExperience(
        payload,
        requestSignal,
      );
      if (
        requestSignal.aborted ||
        getState().candidateProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({ message: 'Session changed.', kind: 'cancelled' });
      }
      return {
        experience: response.data.experience,
        message: response.message ?? 'Experience added successfully.',
        ownerUserId,
        sessionGeneration: initialGeneration,
      };
    } catch (error) {
      if (
        isCancelledRequest(error, requestSignal) ||
        getState().candidateProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({ message: 'Request cancelled.', kind: 'cancelled' });
      }
      if (isAccessDenied(error)) {
        dispatch(logout());
        return rejectWithValue({
          message: extractErrorMessage(error, 'Candidate access denied.'),
          kind: 'denied',
        });
      }
      return rejectWithValue({
        message: extractErrorMessage(error, 'Failed to add experience.'),
        kind: 'validation',
        timelineFieldErrors: extractTimelineFieldErrors(error),
      });
    }
  },
);

export const updateExperienceThunk = createAsyncThunk<
  CandidateExperienceSuccessResult,
  { id: string; payload: SaveCandidateExperiencePayload },
  { state: ThunkRootState; rejectValue: CandidateProfileThunkError }
>(
  'candidateProfile/updateExperience',
  async ({ id, payload }, { dispatch, getState, rejectWithValue, signal }) => {
    const initialGeneration = getState().candidateProfile.sessionGeneration;
    const ownerUserId = getState().auth.user?.id ?? null;
    const requestSignal = combineAbortSignals(signal, sessionSignal());

    try {
      const response = await candidateProfileService.updateExperience(
        id,
        payload,
        requestSignal,
      );
      if (
        requestSignal.aborted ||
        getState().candidateProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({ message: 'Session changed.', kind: 'cancelled' });
      }
      return {
        experience: response.data.experience,
        message: response.message ?? 'Experience updated successfully.',
        ownerUserId,
        sessionGeneration: initialGeneration,
      };
    } catch (error) {
      if (
        isCancelledRequest(error, requestSignal) ||
        getState().candidateProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({ message: 'Request cancelled.', kind: 'cancelled' });
      }
      if (isAccessDenied(error)) {
        dispatch(logout());
        return rejectWithValue({
          message: extractErrorMessage(error, 'Candidate access denied.'),
          kind: 'denied',
        });
      }
      return rejectWithValue({
        message: extractErrorMessage(error, 'Failed to update experience.'),
        kind: 'validation',
        timelineFieldErrors: extractTimelineFieldErrors(error),
      });
    }
  },
);

export const deleteExperienceThunk = createAsyncThunk<
  CandidateTimelineDeleteResult,
  string,
  { state: ThunkRootState; rejectValue: CandidateProfileThunkError }
>(
  'candidateProfile/deleteExperience',
  async (id, { dispatch, getState, rejectWithValue, signal }) => {
    const initialGeneration = getState().candidateProfile.sessionGeneration;
    const ownerUserId = getState().auth.user?.id ?? null;
    const requestSignal = combineAbortSignals(signal, sessionSignal());

    try {
      const response = await candidateProfileService.deleteExperience(
        id,
        requestSignal,
      );
      if (
        requestSignal.aborted ||
        getState().candidateProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({ message: 'Session changed.', kind: 'cancelled' });
      }
      return {
        id,
        message: response.message ?? 'Experience deleted successfully.',
        ownerUserId,
        sessionGeneration: initialGeneration,
      };
    } catch (error) {
      if (
        isCancelledRequest(error, requestSignal) ||
        getState().candidateProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({ message: 'Request cancelled.', kind: 'cancelled' });
      }
      if (isAccessDenied(error)) {
        dispatch(logout());
        return rejectWithValue({
          message: extractErrorMessage(error, 'Candidate access denied.'),
          kind: 'denied',
        });
      }
      return rejectWithValue({
        message: extractErrorMessage(error, 'Failed to delete experience.'),
        kind: 'validation',
      });
    }
  },
);

export const addEducationThunk = createAsyncThunk<
  CandidateEducationSuccessResult,
  SaveCandidateEducationPayload,
  { state: ThunkRootState; rejectValue: CandidateProfileThunkError }
>(
  'candidateProfile/addEducation',
  async (payload, { dispatch, getState, rejectWithValue, signal }) => {
    const initialGeneration = getState().candidateProfile.sessionGeneration;
    const ownerUserId = getState().auth.user?.id ?? null;
    const requestSignal = combineAbortSignals(signal, sessionSignal());

    try {
      const response = await candidateProfileService.addEducation(
        payload,
        requestSignal,
      );
      if (
        requestSignal.aborted ||
        getState().candidateProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({ message: 'Session changed.', kind: 'cancelled' });
      }
      return {
        education: response.data.education,
        message: response.message ?? 'Education added successfully.',
        ownerUserId,
        sessionGeneration: initialGeneration,
      };
    } catch (error) {
      if (
        isCancelledRequest(error, requestSignal) ||
        getState().candidateProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({ message: 'Request cancelled.', kind: 'cancelled' });
      }
      if (isAccessDenied(error)) {
        dispatch(logout());
        return rejectWithValue({
          message: extractErrorMessage(error, 'Candidate access denied.'),
          kind: 'denied',
        });
      }
      return rejectWithValue({
        message: extractErrorMessage(error, 'Failed to add education.'),
        kind: 'validation',
        timelineFieldErrors: extractTimelineFieldErrors(error),
      });
    }
  },
);

export const updateEducationThunk = createAsyncThunk<
  CandidateEducationSuccessResult,
  { id: string; payload: SaveCandidateEducationPayload },
  { state: ThunkRootState; rejectValue: CandidateProfileThunkError }
>(
  'candidateProfile/updateEducation',
  async ({ id, payload }, { dispatch, getState, rejectWithValue, signal }) => {
    const initialGeneration = getState().candidateProfile.sessionGeneration;
    const ownerUserId = getState().auth.user?.id ?? null;
    const requestSignal = combineAbortSignals(signal, sessionSignal());

    try {
      const response = await candidateProfileService.updateEducation(
        id,
        payload,
        requestSignal,
      );
      if (
        requestSignal.aborted ||
        getState().candidateProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({ message: 'Session changed.', kind: 'cancelled' });
      }
      return {
        education: response.data.education,
        message: response.message ?? 'Education updated successfully.',
        ownerUserId,
        sessionGeneration: initialGeneration,
      };
    } catch (error) {
      if (
        isCancelledRequest(error, requestSignal) ||
        getState().candidateProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({ message: 'Request cancelled.', kind: 'cancelled' });
      }
      if (isAccessDenied(error)) {
        dispatch(logout());
        return rejectWithValue({
          message: extractErrorMessage(error, 'Candidate access denied.'),
          kind: 'denied',
        });
      }
      return rejectWithValue({
        message: extractErrorMessage(error, 'Failed to update education.'),
        kind: 'validation',
        timelineFieldErrors: extractTimelineFieldErrors(error),
      });
    }
  },
);

export const deleteEducationThunk = createAsyncThunk<
  CandidateTimelineDeleteResult,
  string,
  { state: ThunkRootState; rejectValue: CandidateProfileThunkError }
>(
  'candidateProfile/deleteEducation',
  async (id, { dispatch, getState, rejectWithValue, signal }) => {
    const initialGeneration = getState().candidateProfile.sessionGeneration;
    const ownerUserId = getState().auth.user?.id ?? null;
    const requestSignal = combineAbortSignals(signal, sessionSignal());

    try {
      const response = await candidateProfileService.deleteEducation(
        id,
        requestSignal,
      );
      if (
        requestSignal.aborted ||
        getState().candidateProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({ message: 'Session changed.', kind: 'cancelled' });
      }
      return {
        id,
        message: response.message ?? 'Education deleted successfully.',
        ownerUserId,
        sessionGeneration: initialGeneration,
      };
    } catch (error) {
      if (
        isCancelledRequest(error, requestSignal) ||
        getState().candidateProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({ message: 'Request cancelled.', kind: 'cancelled' });
      }
      if (isAccessDenied(error)) {
        dispatch(logout());
        return rejectWithValue({
          message: extractErrorMessage(error, 'Candidate access denied.'),
          kind: 'denied',
        });
      }
      return rejectWithValue({
        message: extractErrorMessage(error, 'Failed to delete education.'),
        kind: 'validation',
      });
    }
  },
);
