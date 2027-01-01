import { createAsyncThunk } from '@reduxjs/toolkit';
import { isAxiosError } from 'axios';
import { isAccessDenied } from '../../../services/api/refresh';
import { sessionSignal } from '../../../services/api/session';
import type { NormalizedApiError } from '../../../services/api/types/axios.types';
import type { ApiErrorResponse } from '../../../types/api.types';
import type { AuthUser } from '../../auth/types/auth.types';
import { logout } from '../../auth/store/authSlice';
import {
  organizationProfileService,
  unwrapOrganizationProfile,
} from '../services/organizationProfile.service';
import type {
  OrganizationProfile,
  OrganizationProfileFieldErrorKey,
  OrganizationProfileFieldErrors,
  OrganizationProfileState,
  SaveOrganizationProfilePayload,
  UpdateOrganizationProfilePayload,
} from '../types/organization.types';

export interface OrganizationProfileThunkError {
  message: string;
  kind: 'denied' | 'unavailable' | 'validation' | 'cancelled';
  fieldErrors?: OrganizationProfileFieldErrors;
}

export interface OrganizationProfileSuccessResult {
  profile: OrganizationProfile | null;
  message: string | null;
  ownerUserId: string | null;
  sessionGeneration: number;
}

interface ThunkRootState {
  auth: { user: AuthUser | null };
  organizationProfile: OrganizationProfileState;
}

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

const KNOWN_FORM_FIELDS = new Set<OrganizationProfileFieldErrorKey>([
  'name',
  'shortDescription',
  'location',
  'industry',
  'employeeCount',
  'websiteUrl',
  'tags',
  'about',
  'tagInput',
]);

function normalizeFieldKey(
  rawPath?: string,
): OrganizationProfileFieldErrorKey | null {
  if (!rawPath) return null;
  const withoutLocation = rawPath.replace(/^body\./, '');
  const rootKey = withoutLocation.split('.')[0];
  if (rootKey === 'tags') return 'tagInput';
  if (KNOWN_FORM_FIELDS.has(rootKey as OrganizationProfileFieldErrorKey)) {
    return rootKey as OrganizationProfileFieldErrorKey;
  }
  return null;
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

function extractFieldErrors(error: unknown): OrganizationProfileFieldErrors {
  const apiError = getApiErrorData(error);
  const fieldErrors: OrganizationProfileFieldErrors = {};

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

export const fetchOrganizationProfileThunk = createAsyncThunk<
  OrganizationProfileSuccessResult,
  void,
  { state: ThunkRootState; rejectValue: OrganizationProfileThunkError }
>(
  'organizationProfile/fetch',
  async (_, { dispatch, getState, rejectWithValue, signal }) => {
    const initialGeneration = getState().organizationProfile.sessionGeneration;
    const ownerUserId = getState().auth.user?.id ?? null;
    const activeSessionSignal = sessionSignal();
    const requestSignal = combineAbortSignals(signal, activeSessionSignal);

    try {
      const response = await organizationProfileService.getProfile(requestSignal);
      if (
        requestSignal.aborted ||
        getState().organizationProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({
          message: 'Session changed.',
          kind: 'cancelled',
        });
      }

      return {
        profile: unwrapOrganizationProfile(response.data),
        message: response.message ?? null,
        ownerUserId,
        sessionGeneration: initialGeneration,
      };
    } catch (error) {
      if (
        isCancelledRequest(error, requestSignal) ||
        getState().organizationProfile.sessionGeneration !== initialGeneration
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
          message: extractErrorMessage(error, 'Recruiter access denied.'),
          kind: 'denied',
        });
      }

      return rejectWithValue({
        message: extractErrorMessage(
          error,
          'Unable to load organization profile. Check your connection and try again.',
        ),
        kind: 'unavailable',
      });
    }
  },
);

export const createOrganizationProfileThunk = createAsyncThunk<
  OrganizationProfileSuccessResult,
  SaveOrganizationProfilePayload,
  { state: ThunkRootState; rejectValue: OrganizationProfileThunkError }
>(
  'organizationProfile/create',
  async (payload, { dispatch, getState, rejectWithValue, signal }) => {
    const initialGeneration = getState().organizationProfile.sessionGeneration;
    const ownerUserId = getState().auth.user?.id ?? null;
    const activeSessionSignal = sessionSignal();
    const requestSignal = combineAbortSignals(signal, activeSessionSignal);

    try {
      const response = await organizationProfileService.createProfile(
        payload,
        requestSignal,
      );
      if (
        requestSignal.aborted ||
        getState().organizationProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({
          message: 'Session changed.',
          kind: 'cancelled',
        });
      }

      return {
        profile: unwrapOrganizationProfile(response.data),
        message: response.message ?? 'Organization profile created successfully.',
        ownerUserId,
        sessionGeneration: initialGeneration,
      };
    } catch (error) {
      if (
        isCancelledRequest(error, requestSignal) ||
        getState().organizationProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({
          message: 'Request cancelled.',
          kind: 'cancelled',
        });
      }

      if (isAccessDenied(error)) {
        dispatch(logout());
        return rejectWithValue({
          message: extractErrorMessage(error, 'Recruiter access denied.'),
          kind: 'denied',
        });
      }

      return rejectWithValue({
        message: extractErrorMessage(
          error,
          'Failed to create organization profile.',
        ),
        kind: 'validation',
        fieldErrors: extractFieldErrors(error),
      });
    }
  },
);

export const updateOrganizationProfileThunk = createAsyncThunk<
  OrganizationProfileSuccessResult,
  UpdateOrganizationProfilePayload,
  { state: ThunkRootState; rejectValue: OrganizationProfileThunkError }
>(
  'organizationProfile/update',
  async (payload, { dispatch, getState, rejectWithValue, signal }) => {
    const initialGeneration = getState().organizationProfile.sessionGeneration;
    const ownerUserId = getState().auth.user?.id ?? null;
    const activeSessionSignal = sessionSignal();
    const requestSignal = combineAbortSignals(signal, activeSessionSignal);

    try {
      const response = await organizationProfileService.updateProfile(
        payload,
        requestSignal,
      );
      if (
        requestSignal.aborted ||
        getState().organizationProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({
          message: 'Session changed.',
          kind: 'cancelled',
        });
      }

      return {
        profile: unwrapOrganizationProfile(response.data),
        message: response.message ?? 'Organization profile updated successfully.',
        ownerUserId,
        sessionGeneration: initialGeneration,
      };
    } catch (error) {
      if (
        isCancelledRequest(error, requestSignal) ||
        getState().organizationProfile.sessionGeneration !== initialGeneration
      ) {
        return rejectWithValue({
          message: 'Request cancelled.',
          kind: 'cancelled',
        });
      }

      if (isAccessDenied(error)) {
        dispatch(logout());
        return rejectWithValue({
          message: extractErrorMessage(error, 'Recruiter access denied.'),
          kind: 'denied',
        });
      }

      return rejectWithValue({
        message: extractErrorMessage(
          error,
          'Failed to update organization profile.',
        ),
        kind: 'validation',
        fieldErrors: extractFieldErrors(error),
      });
    }
  },
);
