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
  ownerUserId: null,
  verified: false,
  unavailable: false,
  loading: false,
  saving: false,
  error: null,
  saveError: null,
  fieldErrors: {},
  successMessage: null,
  activeRequestId: null,
  sessionGeneration: 0,
};

function resetForSessionChange(
  state: OrganizationProfileState,
): OrganizationProfileState {
  return {
    ...initialState,
    sessionGeneration: state.sessionGeneration + 1,
  };
}

const organizationProfileSlice = createSlice({
  name: 'organizationProfile',
  initialState,
  reducers: {
    clearOrganizationProfileError(state) {
      state.error = null;
      state.saveError = null;
      state.fieldErrors = {};
    },
    clearOrganizationProfileSaveError(state) {
      state.saveError = null;
      state.fieldErrors = {};
    },
    clearOrganizationProfileSuccess(state) {
      state.successMessage = null;
    },
    resetOrganizationProfile(state) {
      return resetForSessionChange(state);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrganizationProfileThunk.pending, (state, action) => {
        state.loading = true;
        state.verified = false;
        state.unavailable = false;
        state.error = null;
        state.activeRequestId = action.meta.requestId;
      })
      .addCase(fetchOrganizationProfileThunk.fulfilled, (state, action) => {
        if (
          state.activeRequestId !== action.meta.requestId ||
          state.sessionGeneration !== action.payload.sessionGeneration
        ) {
          return;
        }
        state.loading = false;
        state.activeRequestId = null;
        state.profile = action.payload.profile;
        state.ownerUserId = action.payload.ownerUserId;
        state.verified = true;
        state.unavailable = false;
        state.error = null;
      })
      .addCase(fetchOrganizationProfileThunk.rejected, (state, action) => {
        if (state.activeRequestId !== action.meta.requestId) {
          return;
        }
        state.loading = false;
        state.activeRequestId = null;
        if (action.payload?.kind === 'cancelled') {
          return;
        }
        state.profile = null;
        state.ownerUserId = null;
        state.verified = false;
        state.unavailable = action.payload?.kind !== 'denied';
        state.error =
          action.payload?.message ??
          'Unable to load organization profile. Check your connection and try again.';
      })
      .addCase(createOrganizationProfileThunk.pending, (state, action) => {
        state.saving = true;
        state.error = null;
        state.saveError = null;
        state.fieldErrors = {};
        state.successMessage = null;
        state.activeRequestId = action.meta.requestId;
      })
      .addCase(createOrganizationProfileThunk.fulfilled, (state, action) => {
        if (
          state.activeRequestId !== action.meta.requestId ||
          state.sessionGeneration !== action.payload.sessionGeneration
        ) {
          return;
        }
        state.saving = false;
        state.activeRequestId = null;
        state.profile = action.payload.profile;
        state.ownerUserId = action.payload.ownerUserId;
        state.verified = true;
        state.unavailable = false;
        state.error = null;
        state.saveError = null;
        state.fieldErrors = {};
        state.successMessage = action.payload.message;
      })
      .addCase(createOrganizationProfileThunk.rejected, (state, action) => {
        if (state.activeRequestId !== action.meta.requestId) {
          return;
        }
        state.saving = false;
        state.activeRequestId = null;
        if (action.payload?.kind === 'cancelled') {
          return;
        }
        if (action.payload?.kind === 'denied') {
          state.profile = null;
          state.ownerUserId = null;
          state.verified = false;
        }
        const message =
          action.payload?.message ?? 'Failed to create organization profile.';
        state.saveError = message;
        state.fieldErrors = action.payload?.fieldErrors ?? {};
      })
      .addCase(updateOrganizationProfileThunk.pending, (state, action) => {
        state.saving = true;
        state.error = null;
        state.saveError = null;
        state.fieldErrors = {};
        state.successMessage = null;
        state.activeRequestId = action.meta.requestId;
      })
      .addCase(updateOrganizationProfileThunk.fulfilled, (state, action) => {
        if (
          state.activeRequestId !== action.meta.requestId ||
          state.sessionGeneration !== action.payload.sessionGeneration
        ) {
          return;
        }
        state.saving = false;
        state.activeRequestId = null;
        state.profile = action.payload.profile;
        state.ownerUserId = action.payload.ownerUserId;
        state.verified = true;
        state.unavailable = false;
        state.error = null;
        state.saveError = null;
        state.fieldErrors = {};
        state.successMessage = action.payload.message;
      })
      .addCase(updateOrganizationProfileThunk.rejected, (state, action) => {
        if (state.activeRequestId !== action.meta.requestId) {
          return;
        }
        state.saving = false;
        state.activeRequestId = null;
        if (action.payload?.kind === 'cancelled') {
          return;
        }
        if (action.payload?.kind === 'denied') {
          state.profile = null;
          state.ownerUserId = null;
          state.verified = false;
        }
        const message =
          action.payload?.message ?? 'Failed to update organization profile.';
        state.saveError = message;
        state.fieldErrors = action.payload?.fieldErrors ?? {};
      })
      .addCase(logout, (state) => resetForSessionChange(state))
      .addCase(adminSignedIn, (state) => resetForSessionChange(state))
      .addCase(loginThunk.fulfilled, (state) => resetForSessionChange(state))
      .addCase(logoutThunk.fulfilled, (state) => resetForSessionChange(state))
      .addCase(logoutThunk.rejected, (state) => resetForSessionChange(state))
      .addCase(resetPasswordThunk.fulfilled, (state) =>
        resetForSessionChange(state),
      )
      .addCase(refreshSessionThunk.fulfilled, (state, action) => {
        if (state.ownerUserId && state.ownerUserId !== action.payload.user.id) {
          return resetForSessionChange(state);
        }
        return state;
      })
      .addCase(refreshSessionThunk.rejected, (state, action) => {
        if (action.payload === 'denied') {
          return resetForSessionChange(state);
        }
        return state;
      });
  },
});

export const {
  clearOrganizationProfileError,
  clearOrganizationProfileSaveError,
  clearOrganizationProfileSuccess,
  resetOrganizationProfile,
} = organizationProfileSlice.actions;

export default organizationProfileSlice.reducer;
