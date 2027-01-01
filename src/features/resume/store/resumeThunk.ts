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
} from '../types/resume.types';

export interface ResumeThunkError {
  message: string;
  kind: 'denied' | 'request';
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

function handleThunkError(
  error: unknown,
  fallbackMessage: string,
  dispatch: (action: unknown) => unknown,
  rejectWithValue: (value: ResumeThunkError) => unknown,
) {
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
  { list: ResumeListData; rules: ResumeRules },
  void,
  { rejectValue: ResumeThunkError }
>('resume/fetchAll', async (_, { dispatch, rejectWithValue, signal }) => {
  try {
    const [listResponse, rulesResponse] = await Promise.all([
      resumeService.listResumes(signal),
      resumeService.getRules(signal).catch(() => ({
        data: { rules: DEFAULT_RESUME_RULES },
      })),
    ]);
    return {
      list: listResponse.data,
      rules: rulesResponse.data.rules,
    };
  } catch (error) {
    return handleThunkError(
      error,
      'Unable to load your resumes. Please try again.',
      dispatch,
      rejectWithValue,
    ) as ReturnType<typeof rejectWithValue>;
  }
});

export const uploadResumeThunk = createAsyncThunk<
  ResumeItem,
  File,
  { rejectValue: ResumeThunkError }
>('resume/upload', async (file, { dispatch, rejectWithValue }) => {
  try {
    const response = await resumeService.uploadResume(file);
    return response.data.resume;
  } catch (error) {
    return handleThunkError(
      error,
      'Failed to upload resume. Please try again.',
      dispatch,
      rejectWithValue,
    ) as ReturnType<typeof rejectWithValue>;
  }
});

export const replaceResumeThunk = createAsyncThunk<
  { previousId: string; resume: ResumeItem },
  { resumeId: string; file: File },
  { rejectValue: ResumeThunkError }
>('resume/replace', async ({ resumeId, file }, { dispatch, rejectWithValue }) => {
  try {
    const response = await resumeService.replaceResume(resumeId, file);
    return { previousId: resumeId, resume: response.data.resume };
  } catch (error) {
    return handleThunkError(
      error,
      'Failed to replace resume. Your previous resume is still active.',
      dispatch,
      rejectWithValue,
    ) as ReturnType<typeof rejectWithValue>;
  }
});

export const activateResumeThunk = createAsyncThunk<
  ResumeItem,
  string,
  { rejectValue: ResumeThunkError }
>('resume/activate', async (resumeId, { dispatch, rejectWithValue }) => {
  try {
    const response = await resumeService.activateResume(resumeId);
    return response.data.resume;
  } catch (error) {
    return handleThunkError(
      error,
      'Failed to set primary resume. Please try again.',
      dispatch,
      rejectWithValue,
    ) as ReturnType<typeof rejectWithValue>;
  }
});

export const deleteResumeThunk = createAsyncThunk<
  string,
  string,
  { rejectValue: ResumeThunkError }
>('resume/delete', async (resumeId, { dispatch, rejectWithValue }) => {
  try {
    await resumeService.deleteResume(resumeId);
    return resumeId;
  } catch (error) {
    return handleThunkError(
      error,
      'Failed to delete resume. Please try again.',
      dispatch,
      rejectWithValue,
    ) as ReturnType<typeof rejectWithValue>;
  }
});
