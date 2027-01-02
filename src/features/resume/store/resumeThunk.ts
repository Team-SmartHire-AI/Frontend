import { createAsyncThunk } from '@reduxjs/toolkit';
import { isAxiosError } from 'axios';
import { isAccessDenied } from '../../../services/api/refresh';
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

interface ResumeThunkState {
  auth: {
    sessionGeneration: number;
    user: { id: string } | null;
  };
  resume: Pick<
    ResumeState,
    'uploading' | 'replacingId' | 'activatingId' | 'deletingId'
  >;
}

function isResumeMutating(state: ResumeThunkState): boolean {
  const { uploading, replacingId, activatingId, deletingId } = state.resume;
  return (
    uploading ||
    Boolean(replacingId) ||
    Boolean(activatingId) ||
    Boolean(deletingId)
  );
}

interface ThunkConfig {
  state: ResumeThunkState;
  rejectValue: ResumeThunkError;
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
  return sessionGeneration !== startSession || (user?.id ?? null) !== startUserId;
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
  rejectWithValue: (value: ResumeThunkError) => unknown,
) {
  // Never mutate auth or resume state for a request from an older session.
  if (isSessionStale(getState, startSession, startUserId)) {
    return rejectWithValue(staleError());
  }

  if (isAccessDenied(error)) {
    dispatch(logout());
    return rejectWithValue({
      message: extractErrorMessage(error, 'Session expired. Please sign in again.'),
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
>('resume/fetchAll', async (_, { dispatch, getState, rejectWithValue, signal }) => {
  const startSession = getState().auth.sessionGeneration;
  const startUserId = getState().auth.user?.id ?? null;

  try {
    const [listResponse, rulesResponse] = await Promise.all([
      resumeService.listResumes(signal),
      resumeService.getRules(signal).catch(() => ({
        data: { rules: DEFAULT_RESUME_RULES },
      })),
    ]);

    if (isSessionStale(getState, startSession, startUserId)) {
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
      rejectWithValue,
    ) as ReturnType<typeof rejectWithValue>;
  }
});

export const uploadResumeThunk = createAsyncThunk<
  ResumeItem,
  File,
  ThunkConfig
>(
  'resume/upload',
  async (file, { dispatch, getState, rejectWithValue, signal }) => {
    const startSession = getState().auth.sessionGeneration;
    const startUserId = getState().auth.user?.id ?? null;

    try {
      const response = await resumeService.uploadResume(file, signal);
      if (isSessionStale(getState, startSession, startUserId)) {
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
        rejectWithValue,
      ) as ReturnType<typeof rejectWithValue>;
    }
  },
  {
    condition: (_, { getState }) => !isResumeMutating(getState()),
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

    try {
      const response = await resumeService.replaceResume(resumeId, file, signal);
      if (isSessionStale(getState, startSession, startUserId)) {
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
        rejectWithValue,
      ) as ReturnType<typeof rejectWithValue>;
    }
  },
  {
    condition: (_, { getState }) => !isResumeMutating(getState()),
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

    try {
      const response = await resumeService.activateResume(resumeId, signal);
      if (isSessionStale(getState, startSession, startUserId)) {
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
        rejectWithValue,
      ) as ReturnType<typeof rejectWithValue>;
    }
  },
  {
    condition: (_, { getState }) => !isResumeMutating(getState()),
  },
);

export const deleteResumeThunk = createAsyncThunk<
  string,
  string,
  ThunkConfig
>(
  'resume/delete',
  async (resumeId, { dispatch, getState, rejectWithValue, signal }) => {
    const startSession = getState().auth.sessionGeneration;
    const startUserId = getState().auth.user?.id ?? null;

    try {
      await resumeService.deleteResume(resumeId, signal);
      if (isSessionStale(getState, startSession, startUserId)) {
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
        rejectWithValue,
      ) as ReturnType<typeof rejectWithValue>;
    }
  },
  {
    condition: (_, { getState }) => !isResumeMutating(getState()),
  },
);
