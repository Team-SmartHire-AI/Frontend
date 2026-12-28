import { isAccessDenied } from '../../../services/api/refresh';
import type { RootState } from '../../../store';
import { createAsyncThunk } from '@reduxjs/toolkit';
import { isAxiosError } from 'axios';
import { isNormalizedApiError } from '../../../services/api/interceptors/response.interceptor';
import type {
  ApiErrorResponse,
  ApiValidationDetail,
} from '../../../types/api.types';
import { authService } from '../services/auth.service';
import type {
  AuthThunkError,
  ForgotPasswordPayload,
  LoginFormValues,
  LoginResponseData,
  RecruiterRegisterPayload,
  RecruiterRegisterResponseData,
  RegisterPayload,
  RegisterResponseData,
  ResendOtpPayload,
  ResetPasswordPayload,
  VerifyOtpPayload,
  VerifyOtpResponseData,
} from '../types/auth.types';

function mapValidationDetails(
  details?: ApiValidationDetail[],
): Record<string, string> | undefined {
  if (!Array.isArray(details) || details.length === 0) {
    return undefined;
  }

  const mapped: Record<string, string> = {};
  for (const detail of details) {
    if (detail.path && !mapped[detail.path] && detail.message) {
      mapped[detail.path] = detail.message;
    }
  }

  return Object.keys(mapped).length > 0 ? mapped : undefined;
}

export function extractThunkError(
  error: unknown,
  fallbackMessage: string,
): AuthThunkError {
  if (isNormalizedApiError(error)) {
    const details = error.data?.error?.details;
    const fieldErrors = mapValidationDetails(details);
    const detailSummary =
      Array.isArray(details) && details.length > 0
        ? details
            .map((d) => d.message)
            .filter(Boolean)
            .join('. ')
        : '';

    const message =
      detailSummary && error.message === 'Validation failed'
        ? detailSummary
        : error.message || fallbackMessage;

    return {
      message,
      ...(fieldErrors ? { fieldErrors } : {}),
    };
  }

  if (isAxiosError<ApiErrorResponse>(error)) {
    const details = error.response?.data?.error?.details;
    const fieldErrors = mapValidationDetails(details);
    const message =
      error.response?.data?.message ?? error.message ?? fallbackMessage;
    return {
      message,
      ...(fieldErrors ? { fieldErrors } : {}),
    };
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return { message: error.message };
  }

  return { message: fallbackMessage };
}

export function extractThunkErrorMessage(
  error: unknown,
  fallbackMessage: string,
): string {
  return extractThunkError(error, fallbackMessage).message;
}

export const loginThunk = createAsyncThunk<
  LoginResponseData,
  LoginFormValues,
  { rejectValue: AuthThunkError }
>('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const response = await authService.login(credentials);
    return response.data;
  } catch (error) {
    return rejectWithValue(
      extractThunkError(error, 'Failed to sign in. Please try again.'),
    );
  }
});

export const registerThunk = createAsyncThunk<
  RegisterResponseData,
  RegisterPayload,
  { rejectValue: AuthThunkError }
>('auth/register', async (payload, { rejectWithValue }) => {
  try {
    const response = await authService.register(payload);
    return response.data;
  } catch (error) {
    return rejectWithValue(
      extractThunkError(
        error,
        'We could not create your account. Please try again.',
      ),
    );
  }
});

export const registerRecruiterThunk = createAsyncThunk<
  RecruiterRegisterResponseData,
  RecruiterRegisterPayload,
  { rejectValue: AuthThunkError }
>('auth/registerRecruiter', async (payload, { rejectWithValue }) => {
  try {
    const response = await authService.registerRecruiter(payload);
    return response.data;
  } catch (error) {
    return rejectWithValue(
      extractThunkError(
        error,
        'Failed to create company account. Please try again.',
      ),
    );
  }
});

export const verifyOtpThunk = createAsyncThunk<
  VerifyOtpResponseData,
  VerifyOtpPayload,
  { rejectValue: AuthThunkError }
>('auth/verifyOtp', async (payload, { rejectWithValue }) => {
  try {
    const response = await authService.verifyOtp(payload);
    return response.data;
  } catch (error) {
    return rejectWithValue(
      extractThunkError(
        error,
        'Invalid or expired verification code. Please try again.',
      ),
    );
  }
});

export const verifyPasswordResetOtpThunk = createAsyncThunk<
  VerifyOtpResponseData,
  { email: string; otp: string },
  { rejectValue: AuthThunkError }
>('passwordRecovery/verifyOtp', async (payload, { rejectWithValue }) => {
  try {
    const response = await authService.verifyOtp({
      email: payload.email,
      otp: payload.otp,
      purpose: 'PASSWORD_RESET',
    });
    return response.data;
  } catch (error) {
    return rejectWithValue(
      extractThunkError(
        error,
        'Invalid or expired verification code. Please try again.',
      ),
    );
  }
});

export const resendOtpThunk = createAsyncThunk<
  string,
  ResendOtpPayload,
  { rejectValue: AuthThunkError }
>('auth/resendOtp', async (payload, { rejectWithValue }) => {
  try {
    const response = await authService.resendOtp(payload);
    return response.message;
  } catch (error) {
    return rejectWithValue(
      extractThunkError(
        error,
        'Unable to resend verification code. Please try again.',
      ),
    );
  }
});

export const forgotPasswordThunk = createAsyncThunk<
  { email: string; message: string },
  ForgotPasswordPayload,
  { rejectValue: AuthThunkError }
>('auth/forgotPassword', async (payload, { rejectWithValue }) => {
  try {
    const response = await authService.forgotPassword(payload);
    return {
      email: payload.email,
      message: response.message,
    };
  } catch (error) {
    return rejectWithValue(
      extractThunkError(
        error,
        'Unable to verify your email. Please try again.',
      ),
    );
  }
});

export const resetPasswordThunk = createAsyncThunk<
  LoginResponseData,
  ResetPasswordPayload,
  { rejectValue: AuthThunkError }
>('auth/resetPassword', async (payload, { rejectWithValue }) => {
  try {
    const response = await authService.resetPassword(payload);
    return response.data;
  } catch (error) {
    return rejectWithValue(
      extractThunkError(
        error,
        'Unable to reset your password. Please try again.',
      ),
    );
  }
});

export const logoutThunk = createAsyncThunk<void, void>(
  'auth/logoutRequest',
  async () => {
    try {
      await authService.logout();
    } catch {
      // Clear local auth session even if the server logout call fails
    }
  },
);

export const refreshSessionThunk = createAsyncThunk<
  LoginResponseData,
  void,
  { state: RootState; rejectValue: 'denied' | 'unavailable' }
>('auth/refreshSession', async (_, { rejectWithValue, getState }) => {
  const before = getState().auth;
  const unchanged = () => {
    const current = getState().auth;
    return current.sessionGeneration === before.sessionGeneration && current.accessToken === before.accessToken;
  };
  try {
    const response = await authService.refresh();
    if (!unchanged()) return rejectWithValue('unavailable');
    return response.data;
  } catch (error) {
    return rejectWithValue(unchanged() && isAccessDenied(error) ? 'denied' : 'unavailable');
  }
});
