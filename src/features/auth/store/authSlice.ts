import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthState, LoginResponseData } from '../types/auth.types';
import {
  loginThunk,
  logoutThunk,
  refreshSessionThunk,
  registerRecruiterThunk,
  registerThunk,
  resendOtpThunk,
  resetPasswordThunk,
  verifyOtpThunk,
} from './authThunk';

const initialState: AuthState = {
  user: null,
  accessToken: null,
  pendingVerificationEmail: null,
  otpResentMessage: null,
  isAuthenticated: false,
  loading: false,
  error: null,
};

function isEmailVerificationOtp(action: {
  meta?: { arg?: { purpose?: string } };
}): boolean {
  return (action.meta?.arg?.purpose ?? 'EMAIL_VERIFICATION') === 'EMAIL_VERIFICATION';
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    sessionRestored(state, { payload }: PayloadAction<LoginResponseData>) {
      state.user = payload.user;
      state.accessToken = payload.accessToken;
      state.isAuthenticated = true;
      state.error = null;
      state.loading = false;
    },
    clearAuthError(state) {
      state.error = null;
    },
    clearOtpResentMessage(state) {
      state.otpResentMessage = null;
    },
    clearPendingVerificationEmail(state) {
      state.pendingVerificationEmail = null;
    },
    setAccessToken(state, action: PayloadAction<string>) {
      state.accessToken = action.payload;
      state.isAuthenticated = true;
    },
    logout(state) {
      state.user = null;
      state.accessToken = null;
      state.pendingVerificationEmail = null;
      state.otpResentMessage = null;
      state.isAuthenticated = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.pendingVerificationEmail = null;
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(loginThunk.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.payload?.message ?? 'Failed to sign in. Please try again.';
      })
      .addCase(registerRecruiterThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerRecruiterThunk.fulfilled, (state, action) => {
        state.loading = false;
        if (!state.isAuthenticated) {
          state.user = action.payload.user;
        }
        state.pendingVerificationEmail = action.payload.user.email;
        state.error = null;
      })
      .addCase(registerRecruiterThunk.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.payload?.message ??
          'Failed to create company account. Please try again.';
      })
      .addCase(registerThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.otpResentMessage = null;
      })
      .addCase(registerThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.pendingVerificationEmail = action.payload.user.email;
        state.error = null;
      })
      .addCase(registerThunk.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.payload?.message ??
          'We could not create your account. Please try again.';
      })
      .addCase(verifyOtpThunk.pending, (state, action) => {
        if (!isEmailVerificationOtp(action)) return;
        state.loading = true;
        state.error = null;
      })
      .addCase(verifyOtpThunk.fulfilled, (state, action) => {
        if (!isEmailVerificationOtp(action)) return;

        state.loading = false;
        state.pendingVerificationEmail = null;
        state.otpResentMessage = null;
        state.error = null;

        if (action.payload.accessToken) {
          state.user = action.payload.user;
          state.accessToken = action.payload.accessToken;
          state.isAuthenticated = true;
        } else if (!state.isAuthenticated) {
          // Preserve unauthenticated status unless the backend establishes a session.
          state.user = action.payload.user;
        }
      })
      .addCase(verifyOtpThunk.rejected, (state, action) => {
        if (!isEmailVerificationOtp(action)) return;
        state.loading = false;
        state.error =
          action.payload?.message ??
          'Invalid or expired verification code. Please try again.';
      })
      .addCase(resendOtpThunk.pending, (state, action) => {
        if (!isEmailVerificationOtp(action)) return;
        state.loading = true;
        state.error = null;
        state.otpResentMessage = null;
      })
      .addCase(resendOtpThunk.fulfilled, (state, action) => {
        if (!isEmailVerificationOtp(action)) return;
        state.loading = false;
        state.otpResentMessage = action.payload;
        state.error = null;
      })
      .addCase(resendOtpThunk.rejected, (state, action) => {
        if (!isEmailVerificationOtp(action)) return;
        state.loading = false;
        state.error =
          action.payload?.message ??
          'Unable to resend verification code. Please try again.';
      })
      .addCase(resetPasswordThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.isAuthenticated = true;
        state.pendingVerificationEmail = null;
        state.otpResentMessage = null;
        state.error = null;
      })
      .addCase(logoutThunk.pending, (state) => {
        state.loading = true;
      })
      .addCase(logoutThunk.fulfilled, (state) => {
        state.user = null;
        state.accessToken = null;
        state.pendingVerificationEmail = null;
        state.otpResentMessage = null;
        state.isAuthenticated = false;
        state.loading = false;
        state.error = null;
      })
      .addCase(logoutThunk.rejected, (state) => {
        state.user = null;
        state.accessToken = null;
        state.pendingVerificationEmail = null;
        state.otpResentMessage = null;
        state.isAuthenticated = false;
        state.loading = false;
        state.error = null;
      })
      .addCase(refreshSessionThunk.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.isAuthenticated = true;
        state.loading = false;
        state.error = null;
      })
      .addCase(refreshSessionThunk.rejected, (state, action) => {
        if (action.payload !== 'denied') return;
        state.user = null;
        state.accessToken = null;
        state.isAuthenticated = false;
        state.loading = false;
      });
  },
});

export const {
  sessionRestored,
  clearAuthError,
  clearOtpResentMessage,
  clearPendingVerificationEmail,
  logout,
  setAccessToken,
} = authSlice.actions;
export default authSlice.reducer;
