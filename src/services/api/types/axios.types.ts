import type { LoginResponseData } from '../../../features/auth/types/auth.types';
import type { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { ApiErrorResponse } from '../../../types/api.types';
import type { API_ERROR_KINDS } from '../constants/axios.constants';

export interface RetryableAxiosRequestConfig extends InternalAxiosRequestConfig {
  _session?: AbortSignal;
  _retry?: boolean;
  _skipAuthRefresh?: boolean;
}

export type ApiErrorKind = (typeof API_ERROR_KINDS)[keyof typeof API_ERROR_KINDS];

export interface NormalizedApiError {
  kind: ApiErrorKind;
  message: string;
  status?: number;
  code?: string;
  data?: ApiErrorResponse;
  isCancelled: boolean;
  originalError: AxiosError<ApiErrorResponse> | Error | unknown;
}

export interface ResponseInterceptorOptions {
  onAuthFailure?: () => void;
  onTokenRefreshed?: (session: LoginResponseData) => void;
}

