import { sessionSignal } from '../session';
import { isAccessDenied, refreshSession } from '../refresh';
import { currentAccessToken } from './request.interceptor';
import axios, { type AxiosError, type AxiosInstance, type AxiosResponse } from 'axios';
import type { ApiErrorResponse } from '../../../types/api.types';
import {
  API_ERROR_KINDS,
  API_ERROR_MESSAGES,
  AXIOS_ERROR_CODES,
  HTTP_STATUS,
} from '../constants/axios.constants';
import { API_ENDPOINTS } from '../endpoints';
import type {
  NormalizedApiError,
  ResponseInterceptorOptions,
  RetryableAxiosRequestConfig,
} from '../types/axios.types';

const AUTH_ENDPOINTS_SKIP_REFRESH: readonly string[] = [
  API_ENDPOINTS.ADMIN.LOGIN,
  API_ENDPOINTS.AUTH.LOGIN,
  API_ENDPOINTS.AUTH.REGISTER,
  API_ENDPOINTS.AUTH.RECRUITER_REGISTER,
  API_ENDPOINTS.AUTH.VERIFY_OTP,
  API_ENDPOINTS.AUTH.RESEND_OTP,
  API_ENDPOINTS.AUTH.FORGOT_PASSWORD,
  API_ENDPOINTS.AUTH.RESET_PASSWORD,
  API_ENDPOINTS.AUTH.REFRESH,
  API_ENDPOINTS.AUTH.LOGOUT,
  API_ENDPOINTS.AUTH.GOOGLE,
  API_ENDPOINTS.AUTH.GITHUB,
];

const shouldSkipAuthRefresh = (config?: RetryableAxiosRequestConfig): boolean => {
  if (!config) return true;
  if (config._retry || config._skipAuthRefresh) return true;

  const url = config.url ?? '';
  return AUTH_ENDPOINTS_SKIP_REFRESH.some((endpoint) => url.includes(endpoint));
};

const isTimeoutError = (error: AxiosError<ApiErrorResponse>): boolean => {
  return (
    error.code === AXIOS_ERROR_CODES.TIMEOUT_ABORTED ||
    error.code === AXIOS_ERROR_CODES.TIMEOUT_EXCEEDED ||
    error.message.toLowerCase().includes('timeout')
  );
};

export const isNormalizedApiError = (error: unknown): error is NormalizedApiError => {
  return (
    typeof error === 'object' &&
    error !== null &&
    'kind' in error &&
    'message' in error &&
    'isCancelled' in error &&
    typeof (error as NormalizedApiError).message === 'string' &&
    Object.values(API_ERROR_KINDS).includes((error as NormalizedApiError).kind)
  );
};

export const normalizeAxiosError = (error: unknown): NormalizedApiError => {
  if (
    axios.isCancel(error) ||
    (axios.isAxiosError(error) && error.code === AXIOS_ERROR_CODES.CANCELLED)
  ) {
    return {
      kind: API_ERROR_KINDS.CANCELLED,
      message: API_ERROR_MESSAGES.CANCELLED,
      code: axios.isAxiosError(error) ? error.code : AXIOS_ERROR_CODES.CANCELLED,
      isCancelled: true,
      originalError: error,
    };
  }

  if (!axios.isAxiosError<ApiErrorResponse>(error)) {
    return {
      kind: API_ERROR_KINDS.UNKNOWN,
      message: error instanceof Error ? error.message : API_ERROR_MESSAGES.UNKNOWN,
      isCancelled: false,
      originalError: error,
    };
  }

  // HTTP error: server responded with a non-2xx status code
  if (error.response) {
    const { status, data } = error.response;
    return {
      kind: API_ERROR_KINDS.HTTP,
      message: data?.message || error.message || API_ERROR_MESSAGES.REQUEST_FAILED,
      status,
      code: error.code,
      data,
      isCancelled: false,
      originalError: error,
    };
  }

  // Timeout error: request was sent but timed out before a response arrived
  if (isTimeoutError(error)) {
    return {
      kind: API_ERROR_KINDS.TIMEOUT,
      message: API_ERROR_MESSAGES.TIMEOUT,
      code: error.code,
      isCancelled: false,
      originalError: error,
    };
  }

  // Network error: request was sent but no response was received (e.g. server unreachable, CORS, or offline)
  if (error.request) {
    return {
      kind: API_ERROR_KINDS.NETWORK,
      message: API_ERROR_MESSAGES.NETWORK,
      code: error.code,
      isCancelled: false,
      originalError: error,
    };
  }

  return {
    kind: API_ERROR_KINDS.UNKNOWN,
    message: error.message || API_ERROR_MESSAGES.UNKNOWN,
    code: error.code,
    isCancelled: false,
    originalError: error,
  };
};

export const createResponseErrorInterceptor = (
  axiosInstance: AxiosInstance,
  options: ResponseInterceptorOptions = {},
) => {
  const rotations = new WeakMap<AbortSignal, Promise<string>>();
  let lastRotation: { session: AbortSignal; previous: string; next: string } | undefined;

  return async (error: unknown): Promise<AxiosResponse> => {
    if (
      axios.isCancel(error) ||
      !axios.isAxiosError<ApiErrorResponse>(error) ||
      !error.response ||
      !error.config
    ) {
      return Promise.reject(normalizeAxiosError(error));
    }

    const originalRequest = error.config as RetryableAxiosRequestConfig;
    const isUnauthorized = error.response.status === HTTP_STATUS.UNAUTHORIZED;

    if (!isUnauthorized || shouldSkipAuthRefresh(originalRequest)) {
      return Promise.reject(normalizeAxiosError(error));
    }

    const session = originalRequest._session ?? sessionSignal();
    if (session.aborted) throw new axios.CanceledError('Session ended');
    originalRequest._retry = true;

    const sent = originalRequest.headers.get('Authorization');
    const current = currentAccessToken();
    let token: string;
    if (
      current &&
      lastRotation?.session === session &&
      sent === lastRotation.previous &&
      current === lastRotation?.next
    ) {
      // The old request finished after another request had already rotated the cookie.
      token = current;
    } else {
      if (sent && sent !== 'Bearer ' + current) throw normalizeAxiosError(error);
      let rotation = rotations.get(session);
      if (!rotation) {
        rotation = refreshSession(axiosInstance)
          .then(({ data }) => {
            if (session.aborted || currentAccessToken() !== current)
              throw new Error('Session changed');
            lastRotation = { session, previous: 'Bearer ' + current, next: data.accessToken };
            options.onTokenRefreshed?.(data);
            return data.accessToken;
          })
          .catch((failure) => {
            if (
              !session.aborted &&
              currentAccessToken() === current &&
              isAccessDenied(failure)
            )
              options.onAuthFailure?.();
            throw failure;
          })
          .finally(() => {
            rotations.delete(session);
          });
        rotations.set(session, rotation);
      }
      token = await rotation;
      if (session.aborted) throw new axios.CanceledError('Session ended');
    }
    originalRequest.headers.set('Authorization', 'Bearer ' + token);
    return axiosInstance(originalRequest);
  };
};

export const setupResponseInterceptor = (
  axiosInstance: AxiosInstance,
  options?: ResponseInterceptorOptions,
): void => {
  axiosInstance.interceptors.response.use(
    undefined,
    createResponseErrorInterceptor(axiosInstance, options),
  );
};
