import { createAsyncThunk } from '@reduxjs/toolkit';
import { isAxiosError } from 'axios';
import { isAccessDenied } from '../../../services/api/refresh';
import type { NormalizedApiError } from '../../../services/api/types/axios.types';
import type { ApiErrorResponse } from '../../../types/api.types';
import { logout } from '../../auth/store/authSlice';
import {
  organizationProfileService,
  unwrapOrganizationProfile,
} from '../services/organizationProfile.service';
import type {
  OrganizationProfile,
  SaveOrganizationProfilePayload,
  UpdateOrganizationProfilePayload,
} from '../types/organization.types';

export interface OrganizationProfileThunkError {
  message: string;
  kind: 'denied' | 'unavailable' | 'validation';
}

export interface OrganizationProfileSuccessResult {
  profile: OrganizationProfile | null;
  message: string | null;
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

function isNotFoundError(error: unknown): boolean {
  if (isNormalizedApiError(error)) {
    return error.status === 404;
  }
  if (isAxiosError(error)) {
    return error.response?.status === 404;
  }
  return false;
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
  { rejectValue: OrganizationProfileThunkError }
>(
  'organizationProfile/fetch',
  async (_, { dispatch, rejectWithValue, signal }) => {
    try {
      const response = await organizationProfileService.getProfile(signal);
      return {
        profile: unwrapOrganizationProfile(response.data),
        message: response.message ?? null,
      };
    } catch (error) {
      if (isNotFoundError(error)) {
        return {
          profile: null,
          message: null,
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
  { rejectValue: OrganizationProfileThunkError }
>(
  'organizationProfile/create',
  async (payload, { dispatch, rejectWithValue }) => {
    try {
      const response = await organizationProfileService.createProfile(payload);
      return {
        profile: unwrapOrganizationProfile(response.data),
        message: response.message ?? 'Organization profile created successfully.',
      };
    } catch (error) {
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
      });
    }
  },
);

export const updateOrganizationProfileThunk = createAsyncThunk<
  OrganizationProfileSuccessResult,
  UpdateOrganizationProfilePayload,
  { rejectValue: OrganizationProfileThunkError }
>(
  'organizationProfile/update',
  async (payload, { dispatch, rejectWithValue }) => {
    try {
      const response = await organizationProfileService.updateProfile(payload);
      return {
        profile: unwrapOrganizationProfile(response.data),
        message: response.message ?? 'Organization profile updated successfully.',
      };
    } catch (error) {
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
      });
    }
  },
);
