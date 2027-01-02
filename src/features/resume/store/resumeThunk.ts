import { createAsyncThunk } from '@reduxjs/toolkit';
import { isAxiosError } from 'axios';
import { InvalidSession } from '../../../services/api/refresh';
import { sessionSignal } from '../../../services/api/session';
import type { NormalizedApiError } from '../../../services/api/types/axios.types';
import type { ApiErrorResponse } from '../../../types/api.types';
import { logout } from '../../auth/store/authSlice';
import { DEFAULT_RESUME_RULES } from '../constants/resume.constants';
import { resumeService } from '../services/resume.service';
import type {
  ResumeItem,
  ResumeListData,
  ResumeRules,
  ResumeState,
  ResumeThunkError,
} from '../types/resume.types';
import { triggerResumeFileDownload } from '../utils/downloadResumeFile';

interface ResumeThunkState {
  auth: {
    sessionGeneration: number;
    user: { id: string } | null;
  };
  resume: Pick<
    ResumeState,
    | 'loading'
    | 'uploading'
    | 'replacingId'
    | 'activatingId'
    | 'deletingId'
    | 'downloadingId'
  >;
}

interface ThunkConfig {
  state: ResumeThunkState;
  rejectValue: ResumeThunkError;
}

function canStartResumeMutation(state: ResumeThunkState): boolean {
  const { loading, uploading, replacingId, activatingId, deletingId } =
    state.resume;
  return !(
    loading ||
    uploading ||
    Boolean(replacingId) ||
    Boolean(activatingId) ||
    Boolean(deletingId)
  );
}

function combineAbortSignals(
  thunkSignal: AbortSignal,
  activeSessionSignal: AbortSignal,
): AbortSignal {
  if (typeof AbortSignal.any === 'function') {
    return AbortSignal.any([thunkSignal, activeSessionSignal]);
  }

  const controller = new AbortController();
  const abort = () => controller.abort();
  if (thunkSignal.aborted || activeSessionSignal.aborted) {
    controller.abort();
    return controller.signal;
  }
  thunkSignal.addEventListener('abort', abort, { once: true });
  activeSessionSignal.addEventListener('abort', abort, { once: true });
  return controller.signal;
}

function isNormalizedApiError(error: unknown): error is NormalizedApiError {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const candidate = error as Partial<NormalizedApiError>;
  return (
    typeof candidate.kind === 'string' &&
    typeof candidate.message === 'string' &&
    typeof candidate.isCancelled === 'boolean'
  );
}

function isCancelledRequest(
  error: unknown,
  requestSignal: AbortSignal,
): boolean {
  if (requestSignal.aborted) return true;
  if (isNormalizedApiError(error) && error.isCancelled) return true;
  if (isAxiosError(error) && error.code === 'ERR_CANCELED') return true;
  return false;
}

function isAuthFailure(error: unknown): boolean {
  if (error instanceof InvalidSession) {
    return true;
  }
  if (isNormalizedApiError(error)) {
    return error.status === 401;
  }
  if (isAxiosError(error)) {
    return error.response?.status === 401;
  }
  return (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    error.status === 401
  );
}

function extractErrorMessage(error: unknown, fallbackMessage: string): string {
  if (isNormalizedApiError(error)) {
    return error.data?.message ?? error.message ?? fallbackMessage;
  }
  if (isAxiosError<ApiErrorResponse>(error)) {
    return error.response?.data?.message ?? error.message ?? fallbackMessage;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallbackMessage;
}

function isSessionStale(
  getState: () => ResumeThunkState,
  startSession: number,
  startUserId: string | null,
): boolean {
  const { sessionGeneration, user } = getState().auth;
  return (
    sessionGeneration !== startSession || (user?.id ?? null) !== startUserId
  );
}

function staleError(): ResumeThunkError {
  return {
    message: 'Session changed',
    kind: 'stale',
  };
}

function handleThunkError(
  error: unknown,
  fallbackMessage: string,
  dispatch: (action: unknown) => unknown,
  getState: () => ResumeThunkState,
  startSession: number,
  startUserId: string | null,
  requestSignal: AbortSignal,
  rejectWithValue: (value: ResumeThunkError) => unknown,
) {
  // Never mutate auth or resume state for a cancelled request or older session.
  if (
    isCancelledRequest(error, requestSignal) ||
    isSessionStale(getState, startSession, startUserId)
  ) {
    return rejectWithValue(staleError());
  }

  if (isAuthFailure(error)) {
    dispatch(logout());
    return rejectWithValue({
      message: extractErrorMessage(
        error,
        'Session expired. Please sign in again.',
      ),
      kind: 'denied',
    });
  }

  return rejectWithValue({
    message: extractErrorMessage(error, fallbackMessage),
    kind: 'request',
  });
}

export const fetchResumesThunk = createAsyncThunk<
  { list: ResumeListData; rules: ResumeRules; ownerId: string | null },
  void,
  ThunkConfig
>(
  'resume/fetchAll',
  async (_, { dispatch, getState, rejectWithValue, signal }) => {
    const startSession = getState().auth.sessionGeneration;
    const startUserId = getState().auth.user?.id ?? null;
    const requestSignal = combineAbortSignals(signal, sessionSignal());

    try {
      const [listResponse, rulesResponse] = await Promise.all([
        resumeService.listResumes(requestSignal),
        resumeService.getRules(requestSignal).catch(() => ({
          data: { rules: DEFAULT_RESUME_RULES },
        })),
      ]);

      if (
        requestSignal.aborted ||
        isSessionStale(getState, startSession, startUserId)
      ) {
        return rejectWithValue(staleError());
      }

      return {
        list: listResponse.data,
        rules: rulesResponse.data.rules,
        ownerId: startUserId,
      };
    } catch (error) {
      return handleThunkError(
        error,
        'Unable to load your resumes. Please try again.',
        dispatch,
        getState,
        startSession,
        startUserId,
        requestSignal,
        rejectWithValue,
      ) as ReturnType<typeof rejectWithValue>;
    }
  },
);

export const uploadResumeThunk = createAsyncThunk<
  ResumeItem,
  File,
  ThunkConfig
>(
  'resume/upload',
  async (file, { dispatch, getState, rejectWithValue, signal }) => {
    const startSession = getState().auth.sessionGeneration;
    const startUserId = getState().auth.user?.id ?? null;
    const requestSignal = combineAbortSignals(signal, sessionSignal());

    try {
      const response = await resumeService.uploadResume(file, requestSignal);
      if (
        requestSignal.aborted ||
        isSessionStale(getState, startSession, startUserId)
      ) {
        return rejectWithValue(staleError());
      }
      return response.data.resume;
    } catch (error) {
      return handleThunkError(
        error,
        'Failed to upload resume. Please try again.',
        dispatch,
        getState,
        startSession,
        startUserId,
        requestSignal,
        rejectWithValue,
      ) as ReturnType<typeof rejectWithValue>;
    }
  },
  {
    condition: (_, { getState }) => canStartResumeMutation(getState()),
  },
);

export const replaceResumeThunk = createAsyncThunk<
  { previousId: string; resume: ResumeItem },
  { resumeId: string; file: File },
  ThunkConfig
>(
  'resume/replace',
  async (
    { resumeId, file },
    { dispatch, getState, rejectWithValue, signal },
  ) => {
    const startSession = getState().auth.sessionGeneration;
    const startUserId = getState().auth.user?.id ?? null;
    const requestSignal = combineAbortSignals(signal, sessionSignal());

    try {
      const response = await resumeService.replaceResume(
        resumeId,
        file,
        requestSignal,
      );
      if (
        requestSignal.aborted ||
        isSessionStale(getState, startSession, startUserId)
      ) {
        return rejectWithValue(staleError());
      }
      return { previousId: resumeId, resume: response.data.resume };
    } catch (error) {
      return handleThunkError(
        error,
        'Failed to replace resume. Your previous resume is still active.',
        dispatch,
        getState,
        startSession,
        startUserId,
        requestSignal,
        rejectWithValue,
      ) as ReturnType<typeof rejectWithValue>;
    }
  },
  {
    condition: (_, { getState }) => canStartResumeMutation(getState()),
  },
);

export const activateResumeThunk = createAsyncThunk<
  ResumeItem,
  string,
  ThunkConfig
>(
  'resume/activate',
  async (resumeId, { dispatch, getState, rejectWithValue, signal }) => {
    const startSession = getState().auth.sessionGeneration;
    const startUserId = getState().auth.user?.id ?? null;
    const requestSignal = combineAbortSignals(signal, sessionSignal());

    try {
      const response = await resumeService.activateResume(
        resumeId,
        requestSignal,
      );
      if (
        requestSignal.aborted ||
        isSessionStale(getState, startSession, startUserId)
      ) {
        return rejectWithValue(staleError());
      }
      return response.data.resume;
    } catch (error) {
      return handleThunkError(
        error,
        'Failed to set primary resume. Please try again.',
        dispatch,
        getState,
        startSession,
        startUserId,
        requestSignal,
        rejectWithValue,
      ) as ReturnType<typeof rejectWithValue>;
    }
  },
  {
    condition: (_, { getState }) => canStartResumeMutation(getState()),
  },
);

export const deleteResumeThunk = createAsyncThunk<string, string, ThunkConfig>(
  'resume/delete',
  async (resumeId, { dispatch, getState, rejectWithValue, signal }) => {
    const startSession = getState().auth.sessionGeneration;
    const startUserId = getState().auth.user?.id ?? null;
    const requestSignal = combineAbortSignals(signal, sessionSignal());

    try {
      await resumeService.deleteResume(resumeId, requestSignal);
      if (
        requestSignal.aborted ||
        isSessionStale(getState, startSession, startUserId)
      ) {
        return rejectWithValue(staleError());
      }
      return resumeId;
    } catch (error) {
      return handleThunkError(
        error,
        'Failed to delete resume. Please try again.',
        dispatch,
        getState,
        startSession,
        startUserId,
        requestSignal,
        rejectWithValue,
      ) as ReturnType<typeof rejectWithValue>;
    }
  },
  {
    condition: (_, { getState }) => canStartResumeMutation(getState()),
  },
);

export const downloadResumeThunk = createAsyncThunk<
  string,
  ResumeItem,
  ThunkConfig
>(
  'resume/download',
  async (resume, { dispatch, getState, rejectWithValue, signal }) => {
    const startSession = getState().auth.sessionGeneration;
    const startUserId = getState().auth.user?.id ?? null;
    const requestSignal = combineAbortSignals(signal, sessionSignal());

    try {
      const blob = await resumeService.downloadResume(resume.id, requestSignal);
      if (
        requestSignal.aborted ||
        isSessionStale(getState, startSession, startUserId)
      ) {
        return rejectWithValue(staleError());
      }
      triggerResumeFileDownload(blob, resume.fileName);
      return resume.id;
    } catch (error) {
      return handleThunkError(
        error,
        resume.scanStatus === 'INFECTED'
          ? 'This resume is blocked for security reasons.'
          : 'Unable to open resume. Please try again.',
        dispatch,
        getState,
        startSession,
        startUserId,
        requestSignal,
        rejectWithValue,
      ) as ReturnType<typeof rejectWithValue>;
    }
  },
  {
    condition: (_, { getState }) => getState().resume.downloadingId === null,
  },
);
