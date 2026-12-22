import { createSlice } from '@reduxjs/toolkit';
import type { AuthState } from '../types/auth.types';
import { loginThunk, registerRecruiterThunk } from './authThunk';

const initialState: AuthState = {
  user: null,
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
    logout(state) {
      state.user = null;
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
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(loginThunk.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.payload ?? 'Failed to sign in. Please try again.';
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
          action.payload ??
          'Failed to create company account. Please try again.';
      });
  },
});

export const { clearAuthError, logout } = authSlice.actions;
export default authSlice.reducer;
