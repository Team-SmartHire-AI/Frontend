import { createAsyncThunk } from '@reduxjs/toolkit';
import { isAxiosError } from 'axios';
import { isAccessDenied } from '../../../services/api/refresh';
import type { NormalizedApiError } from '../../../services/api/types/axios.types';
import type { ApiErrorResponse } from '../../../types/api.types';
import { logout } from '../../auth/store/authSlice';
import { adminProfileService } from '../services/adminProfile.service';
import type {
  AdminProfile,
  UpdateAdminProfilePayload,
} from '../types/adminProfile.types';

export interface AdminProfileThunkError {
  message: string;
  kind: 'denied' | 'unavailable';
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

export const fetchAdminProfileThunk = createAsyncThunk<
  AdminProfile,
  void,
  { rejectValue: AdminProfileThunkError }
>('adminProfile/fetch', async (_, { dispatch, rejectWithValue, signal }) => {
  try {
    const response = await adminProfileService.getProfile(signal);
    return response.data.profile;
  } catch (error) {
    if (isAccessDenied(error)) {
      dispatch(logout());
      return rejectWithValue({
        message: extractErrorMessage(error, 'Administrator access denied.'),
        kind: 'denied',
      });
    }
    return rejectWithValue({
      message: extractErrorMessage(
        error,
        'Unable to verify administrator access. Check your connection and try again.',
      ),
      kind: 'unavailable',
    });
  }
});

export const updateAdminProfileThunk = createAsyncThunk<
  AdminProfile,
  UpdateAdminProfilePayload,
  { rejectValue: AdminProfileThunkError }
>('adminProfile/update', async (payload, { dispatch, rejectWithValue }) => {
  try {
    const response = await adminProfileService.updateProfile(payload);
    return response.data.profile;
  } catch (error) {
    if (isAccessDenied(error)) {
      dispatch(logout());
      return rejectWithValue({
        message: extractErrorMessage(error, 'Administrator access denied.'),
        kind: 'denied',
      });
    }
    return rejectWithValue({
      message: extractErrorMessage(error, 'Failed to update admin profile.'),
      kind: 'unavailable',
    });
  }
});
