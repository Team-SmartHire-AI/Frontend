import { createSlice } from '@reduxjs/toolkit';
import { adminSignedIn, logout } from '../../auth/store/authSlice';
import {
  loginThunk,
  logoutThunk,
  refreshSessionThunk,
  resetPasswordThunk,
} from '../../auth/store/authThunk';
import type { AdminProfileState } from '../types/adminProfile.types';
import {
  fetchAdminProfileThunk,
  updateAdminProfileThunk,
} from './adminProfileThunk';

const initialState: AdminProfileState = {
  profile: null,
  verified: false,
  unavailable: false,
  loading: false,
  updating: false,
  error: null,
  successMessage: null,
};

const adminProfileSlice = createSlice({
  name: 'adminProfile',
  initialState,
  reducers: {
    clearAdminProfileError(state) {
      state.error = null;
    },
    clearAdminProfileSuccess(state) {
      state.successMessage = null;
    },
    resetAdminProfile() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminProfileThunk.pending, (state) => {
        state.loading = true;
        state.verified = false;
        state.unavailable = false;
        state.error = null;
      })
      .addCase(fetchAdminProfileThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.profile = action.payload;
        state.verified = true;
        state.unavailable = false;
        state.error = null;
      })
      .addCase(fetchAdminProfileThunk.rejected, (state, action) => {
        state.loading = false;
        state.profile = null;
        state.verified = false;
        state.unavailable = action.payload?.kind !== 'denied';
        state.error =
          action.payload?.message ??
          'Unable to verify administrator access. Check your connection and try again.';
      })
      .addCase(updateAdminProfileThunk.pending, (state) => {
        state.updating = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(updateAdminProfileThunk.fulfilled, (state, action) => {
        state.updating = false;
        state.profile = action.payload;
        state.verified = true;
        state.unavailable = false;
        state.error = null;
        state.successMessage = 'Profile updated successfully.';
      })
      .addCase(updateAdminProfileThunk.rejected, (state, action) => {
        state.updating = false;
        if (action.payload?.kind === 'denied') {
          state.profile = null;
          state.verified = false;
        }
        state.error =
          action.payload?.message ?? 'Failed to update admin profile.';
      })
      // Centralized cleanup across session termination or account changes
      .addCase(logout, () => initialState)
      .addCase(adminSignedIn, () => initialState)
      .addCase(loginThunk.fulfilled, () => initialState)
      .addCase(logoutThunk.fulfilled, () => initialState)
      .addCase(logoutThunk.rejected, () => initialState)
      .addCase(resetPasswordThunk.fulfilled, () => initialState)
      .addCase(refreshSessionThunk.fulfilled, (state, action) => {
        if (state.profile && state.profile.id !== action.payload.user.id) {
          return initialState;
        }
        return state;
      })
      .addCase(refreshSessionThunk.rejected, (state, action) => {
        if (action.payload === 'denied') {
          return initialState;
        }
        return state;
      });
  },
});

export const {
  clearAdminProfileError,
  clearAdminProfileSuccess,
  resetAdminProfile,
} = adminProfileSlice.actions;
export default adminProfileSlice.reducer;
