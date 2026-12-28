import { createAsyncThunk } from '@reduxjs/toolkit';
import { isAxiosError } from 'axios';
import type { NormalizedApiError } from '../../../services/api/types/axios.types';
import type { ApiErrorResponse } from '../../../types/api.types';
import { adminProfileService } from '../services/adminProfile.service';
import type {
  AdminProfile,
  UpdateAdminProfilePayload,
} from '../types/adminProfile.types';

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

  return 'An unexpected error occurred. Please try again.';
}

export const fetchAdminProfileThunk = createAsyncThunk<
  AdminProfile,
  void,
  { rejectValue: string }
>('adminProfile/fetch', async (_, { rejectWithValue }) => {
  try {
    const response = await adminProfileService.getProfile();
    return response.data.profile;
  } catch (error) {
    return rejectWithValue(
      extractErrorMessage(error, 'Failed to load admin profile.'),
    );
  }
});

export const updateAdminProfileThunk = createAsyncThunk<
  AdminProfile,
  UpdateAdminProfilePayload,
  { rejectValue: string }
>('adminProfile/update', async (payload, { rejectWithValue }) => {
  try {
    const response = await adminProfileService.updateProfile(payload);
    return response.data.profile;
  } catch (error) {
    return rejectWithValue(
      extractErrorMessage(error, 'Failed to update admin profile.'),
    );
  }
});
