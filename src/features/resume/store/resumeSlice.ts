import { createSlice } from '@reduxjs/toolkit';
import { adminSignedIn, logout } from '../../auth/store/authSlice';
import {
  loginThunk,
  logoutThunk,
  refreshSessionThunk,
  resetPasswordThunk,
} from '../../auth/store/authThunk';
import { DEFAULT_RESUME_RULES } from '../constants/resume.constants';
import type { ResumeItem, ResumeState } from '../types/resume.types';
import {
  activateResumeThunk,
  deleteResumeThunk,
  downloadResumeThunk,
  fetchResumesThunk,
  replaceResumeThunk,
  uploadResumeThunk,
} from './resumeThunk';

const initialState: ResumeState = {
  sessionVersion: 0,
  ownerId: null,
  activeRequests: {},
  activeFetchRequestId: null,
  fetchStatus: 'idle',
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

function resetForNewSession(state: ResumeState): ResumeState {
  return {
    ...initialState,
    sessionVersion: state.sessionVersion + 1,
  };
}

function trackRequest(state: ResumeState, requestId: string): void {
  state.activeRequests[requestId] = state.sessionVersion;
}

function consumeCurrentSessionRequest(state: ResumeState, requestId: string): boolean {
  const startedInSession = state.activeRequests[requestId];
  delete state.activeRequests[requestId];
  return startedInSession !== undefined && startedInSession === state.sessionVersion;
}

function invalidatePendingFetch(state: ResumeState): void {
  state.activeFetchRequestId = null;
  state.loading = false;
  if (state.fetchStatus === 'loading') {
    state.fetchStatus = 'success';
  }
}

function upsertResume(
  resumes: ResumeItem[],
  nextResume: ResumeItem,
  excludeId?: string,
): ResumeItem[] {
  const filtered = resumes
    .filter((item) => item.id !== excludeId && item.id !== nextResume.id)
    .map((item) =>
      nextResume.isCurrent ? { ...item, isCurrent: false } : item,
    );
  return [nextResume, ...filtered];
}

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
    resetResumeState(state) {
      return resetForNewSession(state);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchResumesThunk.pending, (state, action) => {
        trackRequest(state, action.meta.requestId);
        state.activeFetchRequestId = action.meta.requestId;
        state.fetchStatus = 'loading';
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchResumesThunk.fulfilled, (state, action) => {
        if (!consumeCurrentSessionRequest(state, action.meta.requestId)) return;
        if (state.activeFetchRequestId !== action.meta.requestId) return;
        state.activeFetchRequestId = null;
        state.fetchStatus = 'success';
        state.loading = false;
        state.ownerId = action.payload.ownerId;
        state.resumes = action.payload.list.resumes;
        state.currentResume = action.payload.list.currentResume;
        state.totalCount = action.payload.list.totalCount;
        state.maxResumesPerUser = action.payload.list.maxResumesPerUser;
        state.rules = action.payload.rules;
        state.error = null;
      })
      .addCase(fetchResumesThunk.rejected, (state, action) => {
        if (!consumeCurrentSessionRequest(state, action.meta.requestId)) return;
        if (state.activeFetchRequestId !== action.meta.requestId) return;
        state.activeFetchRequestId = null;
        state.loading = false;
        if (action.meta.aborted || action.payload?.kind === 'stale') {
          state.fetchStatus = state.resumes.length > 0 ? 'success' : 'idle';
          return;
        }
        state.fetchStatus = 'failed';
        state.error =
          action.payload?.message ??
          'Unable to load your resumes. Please try again.';
      })
      .addCase(uploadResumeThunk.pending, (state, action) => {
        trackRequest(state, action.meta.requestId);
        state.uploading = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(uploadResumeThunk.fulfilled, (state, action) => {
        if (!consumeCurrentSessionRequest(state, action.meta.requestId)) return;
        invalidatePendingFetch(state);
        state.uploading = false;
        const created = action.payload;
        state.resumes = upsertResume(state.resumes, created);
        if (created.isCurrent) {
          state.currentResume = created;
        }
        state.totalCount = state.resumes.length;
        state.successMessage = `"${created.fileName}" uploaded and set as your primary resume.`;
      })
      .addCase(uploadResumeThunk.rejected, (state, action) => {
        if (!consumeCurrentSessionRequest(state, action.meta.requestId)) return;
        state.uploading = false;
        if (action.meta.aborted || action.payload?.kind === 'stale') return;
        state.error =
          action.payload?.message ?? 'Failed to upload resume. Please try again.';
      })
      .addCase(replaceResumeThunk.pending, (state, action) => {
        trackRequest(state, action.meta.requestId);
        state.replacingId = action.meta.arg.resumeId;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(replaceResumeThunk.fulfilled, (state, action) => {
        if (!consumeCurrentSessionRequest(state, action.meta.requestId)) return;
        invalidatePendingFetch(state);
        state.replacingId = null;
        const { previousId, resume } = action.payload;
        state.resumes = upsertResume(state.resumes, resume, previousId);
        if (resume.isCurrent) {
          state.currentResume = resume;
        }
        state.totalCount = state.resumes.length;
        state.successMessage = `Resume replaced with "${resume.fileName}".`;
      })
      .addCase(replaceResumeThunk.rejected, (state, action) => {
        if (!consumeCurrentSessionRequest(state, action.meta.requestId)) return;
        state.replacingId = null;
        if (action.meta.aborted || action.payload?.kind === 'stale') return;
        state.error =
          action.payload?.message ??
          'Failed to replace resume. Your previous resume is still active.';
      })
      .addCase(activateResumeThunk.pending, (state, action) => {
        trackRequest(state, action.meta.requestId);
        state.activatingId = action.meta.arg;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(activateResumeThunk.fulfilled, (state, action) => {
        if (!consumeCurrentSessionRequest(state, action.meta.requestId)) return;
        invalidatePendingFetch(state);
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
        if (!consumeCurrentSessionRequest(state, action.meta.requestId)) return;
        state.activatingId = null;
        if (action.meta.aborted || action.payload?.kind === 'stale') return;
        state.error =
          action.payload?.message ??
          'Failed to set primary resume. Please try again.';
      })
      .addCase(deleteResumeThunk.pending, (state, action) => {
        trackRequest(state, action.meta.requestId);
        state.deletingId = action.meta.arg;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(deleteResumeThunk.fulfilled, (state, action) => {
        if (!consumeCurrentSessionRequest(state, action.meta.requestId)) return;
        invalidatePendingFetch(state);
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
        if (!consumeCurrentSessionRequest(state, action.meta.requestId)) return;
        state.deletingId = null;
        if (action.meta.aborted || action.payload?.kind === 'stale') return;
        state.error =
          action.payload?.message ?? 'Failed to delete resume. Please try again.';
      })
      .addCase(downloadResumeThunk.pending, (state, action) => {
        trackRequest(state, action.meta.requestId);
        state.downloadingId = action.meta.arg.id;
        state.error = null;
      })
      .addCase(downloadResumeThunk.fulfilled, (state, action) => {
        if (!consumeCurrentSessionRequest(state, action.meta.requestId)) return;
        if (state.downloadingId === action.meta.arg.id) {
          state.downloadingId = null;
        }
      })
      .addCase(downloadResumeThunk.rejected, (state, action) => {
        if (!consumeCurrentSessionRequest(state, action.meta.requestId)) return;
        if (state.downloadingId === action.meta.arg.id) {
          state.downloadingId = null;
        }
        if (action.meta.aborted || action.payload?.kind === 'stale') return;
        state.error =
          action.payload?.message ??
          'Unable to open resume. Please try again.';
      })
      // Centralized cleanup across session termination or account changes.
      // Incrementing sessionVersion guarantees pending responses from an older
      // session are discarded instead of repopulating the next user's state.
      .addCase(logout, resetForNewSession)
      .addCase(adminSignedIn, resetForNewSession)
      .addCase(loginThunk.fulfilled, resetForNewSession)
      .addCase(logoutThunk.fulfilled, resetForNewSession)
      .addCase(logoutThunk.rejected, resetForNewSession)
      .addCase(resetPasswordThunk.fulfilled, resetForNewSession)
      .addCase(refreshSessionThunk.fulfilled, (state, action) => {
        if (state.ownerId && state.ownerId !== action.payload.user.id) {
          return resetForNewSession(state);
        }
        state.ownerId = action.payload.user.id;
        return state;
      })
      .addCase(refreshSessionThunk.rejected, (state, action) => {
        if (action.payload === 'denied') {
          return resetForNewSession(state);
        }
        return state;
      });
  },
});

export const {
  setResumeError,
  clearResumeError,
  clearResumeSuccess,
  resetResumeState,
} = resumeSlice.actions;
export default resumeSlice.reducer;
