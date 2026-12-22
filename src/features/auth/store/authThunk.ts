import { createAsyncThunk } from '@reduxjs/toolkit';
import { isAxiosError } from 'axios';
import type { ApiErrorResponse } from '../../../types/api.types';
import { authService } from '../services/auth.service';
import type { LoginFormValues, LoginResponseData } from '../types/auth.types';

export const loginThunk = createAsyncThunk<
  LoginResponseData,
  LoginFormValues,
  { rejectValue: string }
>('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const response = await authService.login(credentials);
    return response.data;
  } catch (error) {
    if (isAxiosError<ApiErrorResponse>(error)) {
      const message =
        error.response?.data?.message ??
        error.message ??
        'Failed to sign in. Please try again.';
      return rejectWithValue(message);
    }
    return rejectWithValue('An unexpected error occurred. Please try again.');
  }
});
