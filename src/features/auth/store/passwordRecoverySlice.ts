import { createSlice, type UnknownAction } from '@reduxjs/toolkit';
import type { PasswordRecoveryState } from '../types/auth.types';
import {
  forgotPasswordThunk,
  logoutThunk,
  resendOtpThunk,
  resetPasswordThunk,
  verifyOtpThunk,
  verifyPasswordResetOtpThunk,
} from './authThunk';

const initialState: PasswordRecoveryState = {
  email: null,
  resetToken: null,
  forgotPasswordMessage: null,
  otpResentMessage: null,
  loading: false,
  error: null,
};

function isPasswordResetResend(action: {
  meta?: { arg?: { purpose?: string } };
}): boolean {
  return action.meta?.arg?.purpose === 'PASSWORD_RESET';
}

function isPasswordResetVerifyOtp(action: {
  meta?: { arg?: { purpose?: string } };
}): boolean {
  return action.meta?.arg?.purpose === 'PASSWORD_RESET';
}

const passwordRecoverySlice = createSlice({
  name: 'passwordRecovery',
  initialState,
  reducers: {
    clearRecoveryError(state) {
      state.error = null;
    },
    clearForgotPasswordMessage(state) {
      state.forgotPasswordMessage = null;
    },
    clearRecoveryOtpMessage(state) {
      state.otpResentMessage = null;
    },
    clearPasswordRecoveryState() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(forgotPasswordThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.forgotPasswordMessage = null;
        state.resetToken = null;
      })
      .addCase(forgotPasswordThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.email = action.payload.email;
        state.forgotPasswordMessage = action.payload.message;
        state.error = null;
      })
      .addCase(forgotPasswordThunk.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.payload?.message ??
          'Unable to send password reset code. Please try again.';
      })
      .addCase(verifyPasswordResetOtpThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(verifyPasswordResetOtpThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.resetToken = action.payload.resetToken ?? null;
        state.email = null;
        state.otpResentMessage = null;
        state.error = null;
      })
      .addCase(verifyPasswordResetOtpThunk.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.payload?.message ??
          'Invalid or expired verification code. Please try again.';
      })
      .addCase(verifyOtpThunk.pending, (state, action) => {
        if (!isPasswordResetVerifyOtp(action)) return;
        state.loading = true;
        state.error = null;
      })
      .addCase(verifyOtpThunk.fulfilled, (state, action) => {
        if (!isPasswordResetVerifyOtp(action)) return;
        state.loading = false;
        state.resetToken = action.payload.resetToken ?? null;
        state.email = null;
        state.otpResentMessage = null;
        state.error = null;
      })
      .addCase(verifyOtpThunk.rejected, (state, action) => {
        if (!isPasswordResetVerifyOtp(action)) return;
        state.loading = false;
        state.error =
          action.payload?.message ??
          'Invalid or expired verification code. Please try again.';
      })
      .addCase(resendOtpThunk.pending, (state, action) => {
        if (!isPasswordResetResend(action)) return;
        state.loading = true;
        state.error = null;
        state.otpResentMessage = null;
      })
      .addCase(resendOtpThunk.fulfilled, (state, action) => {
        if (!isPasswordResetResend(action)) return;
        state.loading = false;
        state.otpResentMessage = action.payload;
        state.error = null;
      })
      .addCase(resendOtpThunk.rejected, (state, action) => {
        if (!isPasswordResetResend(action)) return;
        state.loading = false;
        state.error =
          action.payload?.message ??
          'Unable to resend verification code. Please try again.';
      })
      .addCase(resetPasswordThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(resetPasswordThunk.fulfilled, () => initialState)
      .addCase(resetPasswordThunk.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.payload?.message ??
          'Unable to reset your password. Please try again.';
      })
      .addCase(logoutThunk.fulfilled, () => initialState)
      .addCase(logoutThunk.rejected, () => initialState)
      .addMatcher(
        (action): action is UnknownAction => action.type === 'auth/logout',
        () => initialState,
      );
  },
});

export const {
  clearForgotPasswordMessage,
  clearPasswordRecoveryState,
  clearRecoveryError,
  clearRecoveryOtpMessage,
} = passwordRecoverySlice.actions;
export default passwordRecoverySlice.reducer;
