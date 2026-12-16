import type { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { ApiErrorResponse } from '../../../types/api.types';

export interface RetryableAxiosRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
  _skipAuthRefresh?: boolean;
}

export type ApiErrorKind =
  | 'HTTP_ERROR'
  | 'TIMEOUT_ERROR'
  | 'NETWORK_ERROR'
  | 'CANCELLED_ERROR'
  | 'UNKNOWN_ERROR';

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
}

