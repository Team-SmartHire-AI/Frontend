import { createAsyncThunk } from '@reduxjs/toolkit';
import { isAxiosError } from 'axios';
import type { ApiErrorResponse } from '../../../types/api.types';
import { authService } from '../services/auth.service';
import type {
  LoginFormValues,
  LoginResponseData,
  RecruiterRegisterPayload,
  RecruiterRegisterResponseData,
  ResendOtpPayload,
  VerifyOtpPayload,
  VerifyOtpResponseData,
} from '../types/auth.types';

function extractErrorMessage(error: unknown, fallbackMessage: string): string {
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
      extractErrorMessage(error, 'Failed to sign in. Please try again.'),
    );
  }
});

export const registerRecruiterThunk = createAsyncThunk<
  RecruiterRegisterResponseData,
  RecruiterRegisterPayload,
  { rejectValue: string }
>('auth/registerRecruiter', async (payload, { rejectWithValue }) => {
  try {
    const response = await authService.registerRecruiter(payload);
    return response.data;
  } catch (error) {
    return rejectWithValue(
      extractErrorMessage(
        error,
        'Failed to create company account. Please try again.',
      ),
    );
  }
});

export const verifyOtpThunk = createAsyncThunk<
  VerifyOtpResponseData,
  VerifyOtpPayload,
  { rejectValue: string }
>('auth/verifyOtp', async (payload, { rejectWithValue }) => {
  try {
    const response = await authService.verifyOtp(payload);
    return response.data;
  } catch (error) {
    return rejectWithValue(
      extractErrorMessage(
        error,
        'Failed to verify code. Please check the code and try again.',
      ),
    );
  }
});

export const resendOtpThunk = createAsyncThunk<
  void,
  ResendOtpPayload,
  { rejectValue: string }
>('auth/resendOtp', async (payload, { rejectWithValue }) => {
  try {
    await authService.resendOtp(payload);
  } catch (error) {
    return rejectWithValue(
      extractErrorMessage(
        error,
        'Failed to resend verification code. Please try again.',
      ),
    );
  }
});
