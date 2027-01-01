import { createSlice } from '@reduxjs/toolkit';
import { adminSignedIn, logout } from '../../auth/store/authSlice';
import {
  loginThunk,
  logoutThunk,
  refreshSessionThunk,
  resetPasswordThunk,
} from '../../auth/store/authThunk';
import { DEFAULT_RESUME_RULES } from '../constants/resume.constants';
import type { ResumeState } from '../types/resume.types';
import {
  activateResumeThunk,
  deleteResumeThunk,
  fetchResumesThunk,
  replaceResumeThunk,
  uploadResumeThunk,
} from './resumeThunk';

const initialState: ResumeState = {
  resumes: [],
  currentResume: null,
  rules: DEFAULT_RESUME_RULES,
  totalCount: 0,
  maxResumesPerUser: DEFAULT_RESUME_RULES.maxResumesPerUser,
  loading: false,
  uploading: false,
  replacingId: null,
  activatingId: null,
  deletingId: null,
  downloadingId: null,
  error: null,
  successMessage: null,
};

const resumeSlice = createSlice({
  name: 'resume',
  initialState,
  reducers: {
    setResumeError(state, action: { payload: string | null }) {
      state.error = action.payload;
      if (action.payload) {
        state.successMessage = null;
      }
    },
    clearResumeError(state) {
      state.error = null;
    },
    clearResumeSuccess(state) {
      state.successMessage = null;
    },
    setDownloadingResumeId(state, action: { payload: string | null }) {
      state.downloadingId = action.payload;
    },
    resetResumeState() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchResumesThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchResumesThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.resumes = action.payload.list.resumes;
        state.currentResume = action.payload.list.currentResume;
        state.totalCount = action.payload.list.totalCount;
        state.maxResumesPerUser = action.payload.list.maxResumesPerUser;
        state.rules = action.payload.rules;
        state.error = null;
      })
      .addCase(fetchResumesThunk.rejected, (state, action) => {
        if (action.meta.aborted) return;
        state.loading = false;
        state.error =
          action.payload?.message ??
          'Unable to load your resumes. Please try again.';
      })
      .addCase(uploadResumeThunk.pending, (state) => {
        state.uploading = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(uploadResumeThunk.fulfilled, (state, action) => {
        state.uploading = false;
        const created = action.payload;
        if (created.isCurrent) {
          state.resumes = state.resumes.map((item) => ({
            ...item,
            isCurrent: false,
          }));
          state.currentResume = created;
        }
        state.resumes.unshift(created);
        state.totalCount = state.resumes.length;
        state.successMessage = `"${created.fileName}" uploaded and set as your primary resume.`;
      })
      .addCase(uploadResumeThunk.rejected, (state, action) => {
        state.uploading = false;
        state.error =
          action.payload?.message ?? 'Failed to upload resume. Please try again.';
      })
      .addCase(replaceResumeThunk.pending, (state, action) => {
        state.replacingId = action.meta.arg.resumeId;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(replaceResumeThunk.fulfilled, (state, action) => {
        state.replacingId = null;
        const { previousId, resume } = action.payload;
        state.resumes = state.resumes
          .filter((item) => item.id !== previousId)
          .map((item) => (resume.isCurrent ? { ...item, isCurrent: false } : item));
        state.resumes.unshift(resume);
        if (resume.isCurrent) {
          state.currentResume = resume;
        }
        state.totalCount = state.resumes.length;
        state.successMessage = `Resume replaced with "${resume.fileName}".`;
      })
      .addCase(replaceResumeThunk.rejected, (state, action) => {
        state.replacingId = null;
        state.error =
          action.payload?.message ??
          'Failed to replace resume. Your previous resume is still active.';
      })
      .addCase(activateResumeThunk.pending, (state, action) => {
        state.activatingId = action.meta.arg;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(activateResumeThunk.fulfilled, (state, action) => {
        state.activatingId = null;
        const active = action.payload;
        state.resumes = state.resumes.map((item) => ({
          ...item,
          isCurrent: item.id === active.id,
        }));
        state.currentResume = active;
        state.successMessage = `"${active.fileName}" is now your primary resume.`;
      })
      .addCase(activateResumeThunk.rejected, (state, action) => {
        state.activatingId = null;
        state.error =
          action.payload?.message ??
          'Failed to set primary resume. Please try again.';
      })
      .addCase(deleteResumeThunk.pending, (state, action) => {
        state.deletingId = action.meta.arg;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(deleteResumeThunk.fulfilled, (state, action) => {
        state.deletingId = null;
        const deletedId = action.payload;
        state.resumes = state.resumes.filter((item) => item.id !== deletedId);
        if (state.currentResume?.id === deletedId) {
          state.currentResume = null;
        }
        state.totalCount = state.resumes.length;
        state.successMessage = 'Resume deleted successfully.';
      })
      .addCase(deleteResumeThunk.rejected, (state, action) => {
        state.deletingId = null;
        state.error =
          action.payload?.message ?? 'Failed to delete resume. Please try again.';
      })
      // Centralized cleanup across session termination or account changes
      .addCase(logout, () => initialState)
      .addCase(adminSignedIn, () => initialState)
      .addCase(loginThunk.fulfilled, () => initialState)
      .addCase(logoutThunk.fulfilled, () => initialState)
      .addCase(logoutThunk.rejected, () => initialState)
      .addCase(resetPasswordThunk.fulfilled, () => initialState)
      .addCase(refreshSessionThunk.fulfilled, (state) => state)
      .addCase(refreshSessionThunk.rejected, (state, action) => {
        if (action.payload === 'denied') {
          return initialState;
        }
        return state;
      });
  },
});

export const {
  setResumeError,
  clearResumeError,
  clearResumeSuccess,
  setDownloadingResumeId,
  resetResumeState,
} = resumeSlice.actions;
export default resumeSlice.reducer;
