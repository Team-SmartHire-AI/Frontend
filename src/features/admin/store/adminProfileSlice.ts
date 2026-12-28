import { createSlice } from '@reduxjs/toolkit';
import type { AdminProfileState } from '../types/adminProfile.types';
import {
  fetchAdminProfileThunk,
  updateAdminProfileThunk,
} from './adminProfileThunk';

const initialState: AdminProfileState = {
  profile: null,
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
    resetAdminProfile(state) {
      state.profile = null;
      state.loading = false;
      state.updating = false;
      state.error = null;
      state.successMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminProfileThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAdminProfileThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.profile = action.payload;
        state.error = null;
      })
      .addCase(fetchAdminProfileThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Failed to load admin profile.';
      })
      .addCase(updateAdminProfileThunk.pending, (state) => {
        state.updating = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(updateAdminProfileThunk.fulfilled, (state, action) => {
        state.updating = false;
        state.profile = action.payload;
        state.error = null;
        state.successMessage = 'Profile updated successfully.';
      })
      .addCase(updateAdminProfileThunk.rejected, (state, action) => {
        state.updating = false;
        state.error = action.payload ?? 'Failed to update admin profile.';
      });
  },
});

export const {
  clearAdminProfileError,
  clearAdminProfileSuccess,
  resetAdminProfile,
} = adminProfileSlice.actions;
export default adminProfileSlice.reducer;
