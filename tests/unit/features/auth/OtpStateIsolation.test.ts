import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearPasswordRecoveryState,
  forgotPasswordThunk,
  loginThunk,
  logoutThunk,
  refreshSessionThunk,
  resetPasswordThunk,
  verifyOtpThunk,
  verifyPasswordResetOtpThunk,
} from '../../../../src/features/auth';
import { authService } from '../../../../src/features/auth/services/auth.service';
import { API_ERROR_KINDS } from '../../../../src/services/api/constants/axios.constants';
import type { NormalizedApiError } from '../../../../src/services/api/types/axios.types';
import { createTestStore } from '../../../test-utils';

const AUTH_USER = {
  id: 'user-a',
  name: 'Alice Candidate',
  email: 'alice@example.com',
  role: 'CANDIDATE',
  status: 'ACTIVE',
};

const OTHER_USER = {
  id: 'user-b',
  name: 'Bob Recruiter',
  email: 'bob@acme.com',
  role: 'RECRUITER',
  status: 'ACTIVE',
};

function createHttpError(message: string, status = 400): NormalizedApiError {
  return {
    kind: API_ERROR_KINDS.HTTP,
    message,
    status,
    data: {
      success: false,
      message,
      error: { code: status === 400 ? 'BAD_REQUEST' : 'ERROR' },
    },
    isCancelled: false,
    originalError: new Error(message),
  };
}

describe('OTP & Password Recovery State Isolation', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does not populate auth.user or authenticate on PASSWORD_RESET OTP verification when unauthenticated', async () => {
    const store = createTestStore();
    vi.spyOn(authService, 'verifyOtp').mockResolvedValueOnce({
      success: true,
      message: 'OTP verified',
      data: {
        user: OTHER_USER,
        resetToken: 'reset-token-unauth',
      },
    });

    await store.dispatch(
      verifyPasswordResetOtpThunk({ email: 'bob@acme.com', otp: '123456' }),
    );

    expect(store.getState().auth.user).toBeNull();
    expect(store.getState().auth.accessToken).toBeNull();
    expect(store.getState().auth.isAuthenticated).toBe(false);
    expect(store.getState().passwordRecovery.resetToken).toBe(
      'reset-token-unauth',
    );
    expect(store.getState().passwordRecovery.error).toBeNull();
  });

  it('preserves existing authenticated user and accessToken when verifying a recovery OTP for another account', async () => {
    const store = createTestStore();
    vi.spyOn(authService, 'login').mockResolvedValueOnce({
      success: true,
      message: 'Signed in',
      data: {
        user: AUTH_USER,
        accessToken: 'alice-access-token',
      },
    });

    await store.dispatch(
      loginThunk({ email: 'alice@example.com', password: 'Password@1' }),
    );

    vi.spyOn(authService, 'forgotPassword').mockResolvedValueOnce({
      success: true,
      message: 'Code sent',
      data: null,
    });
    await store.dispatch(forgotPasswordThunk({ email: 'bob@acme.com' }));

    vi.spyOn(authService, 'verifyOtp').mockResolvedValueOnce({
      success: true,
      message: 'OTP verified',
      data: {
        user: OTHER_USER,
        resetToken: 'bob-reset-token',
      },
    });

    await store.dispatch(
      verifyPasswordResetOtpThunk({ email: 'bob@acme.com', otp: '654321' }),
    );

    expect(store.getState().auth.user).toEqual(AUTH_USER);
    expect(store.getState().auth.accessToken).toBe('alice-access-token');
    expect(store.getState().auth.isAuthenticated).toBe(true);
    expect(store.getState().passwordRecovery.resetToken).toBe('bob-reset-token');
    expect(store.getState().passwordRecovery.email).toBeNull();
  });

  it('keeps auth state unchanged even if verifyOtpThunk is dispatched directly with PASSWORD_RESET purpose', async () => {
    const store = createTestStore();
    store.dispatch(
      loginThunk.fulfilled(
        { user: AUTH_USER, accessToken: 'alice-access-token' },
        'req-login',
        { email: 'alice@example.com', password: 'Password@1' },
      ),
    );

    vi.spyOn(authService, 'verifyOtp').mockResolvedValueOnce({
      success: true,
      message: 'OTP verified',
      data: {
        user: OTHER_USER,
        resetToken: 'bob-direct-reset-token',
      },
    });

    await store.dispatch(
      verifyOtpThunk({
        email: 'bob@acme.com',
        otp: '111111',
        purpose: 'PASSWORD_RESET',
      }),
    );

    expect(store.getState().auth.user).toEqual(AUTH_USER);
    expect(store.getState().auth.accessToken).toBe('alice-access-token');
    expect(store.getState().auth.isAuthenticated).toBe(true);
    expect(store.getState().passwordRecovery.resetToken).toBe(
      'bob-direct-reset-token',
    );
  });

  it('does not overwrite an existing authenticated session on EMAIL_VERIFICATION without an accessToken', async () => {
    const store = createTestStore();
    store.dispatch(
      loginThunk.fulfilled(
        { user: AUTH_USER, accessToken: 'alice-access-token' },
        'req-login',
        { email: 'alice@example.com', password: 'Password@1' },
      ),
    );

    vi.spyOn(authService, 'verifyOtp').mockResolvedValueOnce({
      success: true,
      message: 'Email verified',
      data: {
        user: OTHER_USER,
      },
    });

    await store.dispatch(
      verifyOtpThunk({
        email: 'bob@acme.com',
        otp: '222222',
        purpose: 'EMAIL_VERIFICATION',
      }),
    );

    expect(store.getState().auth.user).toEqual(AUTH_USER);
    expect(store.getState().auth.accessToken).toBe('alice-access-token');
    expect(store.getState().auth.isAuthenticated).toBe(true);
  });

  it('isolates invalid and expired OTP errors inside passwordRecovery without corrupting auth state', async () => {
    const store = createTestStore();
    store.dispatch(
      loginThunk.fulfilled(
        { user: AUTH_USER, accessToken: 'alice-access-token' },
        'req-login',
        { email: 'alice@example.com', password: 'Password@1' },
      ),
    );

    vi.spyOn(authService, 'verifyOtp').mockRejectedValueOnce(
      createHttpError('Invalid or expired verification code', 400),
    );

    await store.dispatch(
      verifyPasswordResetOtpThunk({ email: 'bob@acme.com', otp: '999999' }),
    );

    expect(store.getState().passwordRecovery.error).toBe(
      'Invalid or expired verification code',
    );
    expect(store.getState().passwordRecovery.resetToken).toBeNull();
    expect(store.getState().auth.error).toBeNull();
    expect(store.getState().auth.user).toEqual(AUTH_USER);
    expect(store.getState().auth.accessToken).toBe('alice-access-token');
  });

  it('clears password recovery state on cancellation, reset completion, and logout', async () => {
    const store = createTestStore();

    vi.spyOn(authService, 'forgotPassword').mockResolvedValueOnce({
      success: true,
      message: 'Sent',
      data: null,
    });
    await store.dispatch(forgotPasswordThunk({ email: 'alice@example.com' }));

    vi.spyOn(authService, 'verifyOtp').mockResolvedValueOnce({
      success: true,
      message: 'Verified',
      data: { user: AUTH_USER, resetToken: 'token-123' },
    });
    await store.dispatch(
      verifyPasswordResetOtpThunk({
        email: 'alice@example.com',
        otp: '123456',
      }),
    );

    expect(store.getState().passwordRecovery.resetToken).toBe('token-123');

    store.dispatch(clearPasswordRecoveryState());
    expect(store.getState().passwordRecovery).toEqual({
      email: null,
      resetToken: null,
      forgotPasswordMessage: null,
      otpResentMessage: null,
      loading: false,
      error: null,
    });

    vi.spyOn(authService, 'resetPassword').mockResolvedValueOnce({
      success: true,
      message: 'Password reset',
      data: { user: AUTH_USER, accessToken: 'new-session-token' },
    });
    await store.dispatch(
      resetPasswordThunk({ token: 'token-456', newPassword: 'NewPassword@1' }),
    );

    expect(store.getState().auth.isAuthenticated).toBe(true);
    expect(store.getState().auth.accessToken).toBe('new-session-token');
    expect(store.getState().passwordRecovery.resetToken).toBeNull();

    vi.spyOn(authService, 'refresh').mockResolvedValueOnce({
      success: true,
      message: 'Refreshed',
      data: { user: AUTH_USER, accessToken: 'refreshed-token' },
    });
    await store.dispatch(refreshSessionThunk());
    expect(store.getState().auth.accessToken).toBe('refreshed-token');

    vi.spyOn(authService, 'logout').mockResolvedValueOnce(undefined);
    await store.dispatch(logoutThunk());
    expect(store.getState().auth.isAuthenticated).toBe(false);
    expect(store.getState().auth.user).toBeNull();
    expect(store.getState().auth.accessToken).toBeNull();
  });
});
