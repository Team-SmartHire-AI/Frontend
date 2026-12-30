import { createSlice } from '@reduxjs/toolkit';
import { adminSignedIn, logout } from '../../auth/store/authSlice';
import {
  loginThunk,
  logoutThunk,
  refreshSessionThunk,
  resetPasswordThunk,
} from '../../auth/store/authThunk';
import type { OrganizationProfileState } from '../types/organization.types';
import {
  createOrganizationProfileThunk,
  fetchOrganizationProfileThunk,
  updateOrganizationProfileThunk,
} from './organizationProfileThunk';

const initialState: OrganizationProfileState = {
  profile: null,
  verified: false,
  unavailable: false,
  loading: false,
  saving: false,
  error: null,
  successMessage: null,
};

const organizationProfileSlice = createSlice({
  name: 'organizationProfile',
  initialState,
  reducers: {
    clearOrganizationProfileError(state) {
      state.error = null;
    },
    clearOrganizationProfileSuccess(state) {
      state.successMessage = null;
    },
    resetOrganizationProfile() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrganizationProfileThunk.pending, (state) => {
        state.loading = true;
        state.verified = false;
        state.unavailable = false;
        state.error = null;
      })
      .addCase(fetchOrganizationProfileThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.profile = action.payload.profile;
        state.verified = true;
        state.unavailable = false;
        state.error = null;
      })
      .addCase(fetchOrganizationProfileThunk.rejected, (state, action) => {
        state.loading = false;
        state.profile = null;
        state.verified = false;
        state.unavailable = action.payload?.kind !== 'denied';
        state.error =
          action.payload?.message ??
          'Unable to load organization profile. Check your connection and try again.';
      })
      .addCase(createOrganizationProfileThunk.pending, (state) => {
        state.saving = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(createOrganizationProfileThunk.fulfilled, (state, action) => {
        state.saving = false;
        state.profile = action.payload.profile;
        state.verified = true;
        state.unavailable = false;
        state.error = null;
        state.successMessage = action.payload.message;
      })
      .addCase(createOrganizationProfileThunk.rejected, (state, action) => {
        state.saving = false;
        if (action.payload?.kind === 'denied') {
          state.profile = null;
          state.verified = false;
        }
        state.error =
          action.payload?.message ?? 'Failed to create organization profile.';
      })
      .addCase(updateOrganizationProfileThunk.pending, (state) => {
        state.saving = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(updateOrganizationProfileThunk.fulfilled, (state, action) => {
        state.saving = false;
        state.profile = action.payload.profile;
        state.verified = true;
        state.unavailable = false;
        state.error = null;
        state.successMessage = action.payload.message;
      })
      .addCase(updateOrganizationProfileThunk.rejected, (state, action) => {
        state.saving = false;
        if (action.payload?.kind === 'denied') {
          state.profile = null;
          state.verified = false;
        }
        state.error =
          action.payload?.message ?? 'Failed to update organization profile.';
      })
      .addCase(logout, () => initialState)
      .addCase(adminSignedIn, () => initialState)
      .addCase(loginThunk.fulfilled, () => initialState)
      .addCase(logoutThunk.fulfilled, () => initialState)
      .addCase(logoutThunk.rejected, () => initialState)
      .addCase(resetPasswordThunk.fulfilled, () => initialState)
      .addCase(refreshSessionThunk.rejected, (state, action) => {
        if (action.payload === 'denied') {
          return initialState;
        }
        return state;
      });
  },
});

export const {
  clearOrganizationProfileError,
  clearOrganizationProfileSuccess,
  resetOrganizationProfile,
} = organizationProfileSlice.actions;

export default organizationProfileSlice.reducer;
