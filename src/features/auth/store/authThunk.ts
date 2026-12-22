import { createAsyncThunk } from '@reduxjs/toolkit';
import { isAxiosError } from 'axios';
import type { ApiErrorResponse } from '../../../types/api.types';
import { authService } from '../services/auth.service';
import type {
  LoginFormValues,
  LoginResponseData,
  RegisterPayload,
  RegisterResponseData,
} from '../types/auth.types';

function extractThunkErrorMessage(error: unknown, fallbackMessage: string): string {
  if (isAxiosError<ApiErrorResponse>(error)) {
    return error.response?.data?.message ?? error.message ?? fallbackMessage;
  }
  return 'An unexpected error occurred. Please try again.';
}

export const loginThunk = createAsyncThunk<
  LoginResponseData,
  LoginFormValues,
  { rejectValue: string }
>('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const response = await authService.login(credentials);
    return response.data;
  } catch (error) {
    return rejectWithValue(
      extractThunkErrorMessage(error, 'Failed to sign in. Please try again.'),
    );
  }
});

export const registerThunk = createAsyncThunk<
  RegisterResponseData,
  RegisterPayload,
  { rejectValue: string }
>('auth/register', async (payload, { rejectWithValue }) => {
  try {
    const response = await authService.register(payload);
    return response.data;
  } catch (error) {
    return rejectWithValue(
      extractThunkErrorMessage(
        error,
        'We could not create your account. Please try again.',
      ),
    );
  }
});
