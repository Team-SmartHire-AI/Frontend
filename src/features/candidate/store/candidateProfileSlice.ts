import { createSlice } from '@reduxjs/toolkit';
import { adminSignedIn, logout } from '../../auth/store/authSlice';
import {
  loginThunk,
  logoutThunk,
  refreshSessionThunk,
  resetPasswordThunk,
} from '../../auth/store/authThunk';
import type { CandidateProfileState } from '../types/candidateProfile.types';
import {
  createCandidateProfileThunk,
  fetchCandidateProfileThunk,
  updateCandidateProfileThunk,
} from './candidateProfileThunk';

const initialState: CandidateProfileState = {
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
  state: CandidateProfileState,
): CandidateProfileState {
  return {
    ...initialState,
    sessionGeneration: state.sessionGeneration + 1,
  };
}

const candidateProfileSlice = createSlice({
  name: 'candidateProfile',
  initialState,
  reducers: {
    clearCandidateProfileError(state) {
      state.error = null;
      state.saveError = null;
      state.fieldErrors = {};
    },
    clearCandidateProfileSaveError(state) {
      state.saveError = null;
      state.fieldErrors = {};
    },
    clearCandidateProfileSuccess(state) {
      state.successMessage = null;
    },
    resetCandidateProfile(state) {
      return resetForSessionChange(state);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCandidateProfileThunk.pending, (state, action) => {
        state.loading = true;
        state.verified = false;
        state.unavailable = false;
        state.error = null;
        state.activeRequestId = action.meta.requestId;
      })
      .addCase(fetchCandidateProfileThunk.fulfilled, (state, action) => {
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
      .addCase(fetchCandidateProfileThunk.rejected, (state, action) => {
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
          'Unable to load candidate profile. Check your connection and try again.';
      })
      .addCase(createCandidateProfileThunk.pending, (state, action) => {
        state.saving = true;
        state.error = null;
        state.saveError = null;
        state.fieldErrors = {};
        state.successMessage = null;
        state.activeRequestId = action.meta.requestId;
      })
      .addCase(createCandidateProfileThunk.fulfilled, (state, action) => {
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
      .addCase(createCandidateProfileThunk.rejected, (state, action) => {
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
        state.saveError =
          action.payload?.message ?? 'Failed to create candidate profile.';
        state.fieldErrors = action.payload?.fieldErrors ?? {};
      })
      .addCase(updateCandidateProfileThunk.pending, (state, action) => {
        state.saving = true;
        state.error = null;
        state.saveError = null;
        state.fieldErrors = {};
        state.successMessage = null;
        state.activeRequestId = action.meta.requestId;
      })
      .addCase(updateCandidateProfileThunk.fulfilled, (state, action) => {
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
      .addCase(updateCandidateProfileThunk.rejected, (state, action) => {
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
        state.saveError =
          action.payload?.message ?? 'Failed to update candidate profile.';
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
  clearCandidateProfileError,
  clearCandidateProfileSaveError,
  clearCandidateProfileSuccess,
  resetCandidateProfile,
} = candidateProfileSlice.actions;

export default candidateProfileSlice.reducer;
