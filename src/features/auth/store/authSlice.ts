import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthState } from '../types/auth.types';
import {
  forgotPasswordThunk,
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
  pendingVerificationPurpose: null,
  passwordResetToken: null,
  otpResentMessage: null,
  forgotPasswordMessage: null,
  isAuthenticated: false,
  loading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError(state) {
      state.error = null;
    },
    clearOtpResentMessage(state) {
      state.otpResentMessage = null;
    },
    clearForgotPasswordMessage(state) {
      state.forgotPasswordMessage = null;
    },
    clearPendingVerificationEmail(state) {
      state.pendingVerificationEmail = null;
      state.pendingVerificationPurpose = null;
      state.passwordResetToken = null;
    },
    setAccessToken(state, action: PayloadAction<string>) {
      state.accessToken = action.payload;
      state.isAuthenticated = true;
    },
    logout(state) {
      state.user = null;
      state.accessToken = null;
      state.pendingVerificationEmail = null;
      state.pendingVerificationPurpose = null;
      state.passwordResetToken = null;
      state.otpResentMessage = null;
      state.forgotPasswordMessage = null;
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
        state.pendingVerificationPurpose = null;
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
        state.user = action.payload.user;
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
        state.pendingVerificationPurpose = 'EMAIL_VERIFICATION';
        state.error = null;
      })
      .addCase(registerThunk.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.payload?.message ??
          'We could not create your account. Please try again.';
      })
      .addCase(verifyOtpThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(verifyOtpThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        if (action.payload.accessToken) {
          state.accessToken = action.payload.accessToken;
          state.isAuthenticated = true;
        }
        state.passwordResetToken = action.payload.resetToken ?? null;
        state.pendingVerificationEmail = null;
        state.pendingVerificationPurpose = null;
        state.otpResentMessage = null;
        state.error = null;
      })
      .addCase(verifyOtpThunk.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.payload?.message ??
          'Invalid or expired verification code. Please try again.';
      })
      .addCase(resendOtpThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.otpResentMessage = null;
      })
      .addCase(resendOtpThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.otpResentMessage = action.payload;
        state.error = null;
      })
      .addCase(resendOtpThunk.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.payload?.message ??
          'Unable to resend verification code. Please try again.';
      })
      .addCase(forgotPasswordThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.forgotPasswordMessage = null;
        state.passwordResetToken = null;
      })
      .addCase(forgotPasswordThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.pendingVerificationEmail = action.payload.email;
        state.pendingVerificationPurpose = 'PASSWORD_RESET';
        state.forgotPasswordMessage = action.payload.message;
        state.error = null;
      })
      .addCase(forgotPasswordThunk.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.payload?.message ??
          'Unable to send password reset code. Please try again.';
      })
      .addCase(resetPasswordThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(resetPasswordThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.isAuthenticated = true;
        state.pendingVerificationEmail = null;
        state.pendingVerificationPurpose = null;
        state.passwordResetToken = null;
        state.error = null;
      })
      .addCase(resetPasswordThunk.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.payload?.message ??
          'Unable to reset your password. Please try again.';
      })
      .addCase(logoutThunk.pending, (state) => {
        state.loading = true;
      })
      .addCase(logoutThunk.fulfilled, (state) => {
        state.user = null;
        state.accessToken = null;
        state.pendingVerificationEmail = null;
        state.pendingVerificationPurpose = null;
        state.passwordResetToken = null;
        state.otpResentMessage = null;
        state.forgotPasswordMessage = null;
        state.isAuthenticated = false;
        state.loading = false;
        state.error = null;
      })
      .addCase(logoutThunk.rejected, (state) => {
        state.user = null;
        state.accessToken = null;
        state.pendingVerificationEmail = null;
        state.pendingVerificationPurpose = null;
        state.passwordResetToken = null;
        state.otpResentMessage = null;
        state.forgotPasswordMessage = null;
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
      .addCase(refreshSessionThunk.rejected, (state) => {
        state.user = null;
        state.accessToken = null;
        state.isAuthenticated = false;
        state.loading = false;
      });
  },
});

export const {
  clearAuthError,
  clearForgotPasswordMessage,
  clearOtpResentMessage,
  clearPendingVerificationEmail,
  logout,
  setAccessToken,
} = authSlice.actions;
export default authSlice.reducer;
