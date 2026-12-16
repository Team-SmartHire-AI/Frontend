import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosResponse,
} from 'axios';
import type { ApiErrorResponse } from '../../../types/api.types';
import { API_ENDPOINTS } from '../endpoints';
import type {
  NormalizedApiError,
  ResponseInterceptorOptions,
  RetryableAxiosRequestConfig,
} from '../types/axios.types';

const AUTH_ENDPOINTS_SKIP_REFRESH: readonly string[] = [
  API_ENDPOINTS.AUTH.LOGIN,
  API_ENDPOINTS.AUTH.REGISTER,
  API_ENDPOINTS.AUTH.REFRESH,
  API_ENDPOINTS.AUTH.LOGOUT,
];

const shouldSkipAuthRefresh = (config?: RetryableAxiosRequestConfig): boolean => {
  if (!config) return true;
  if (config._retry || config._skipAuthRefresh) return true;

  const url = config.url ?? '';
  return AUTH_ENDPOINTS_SKIP_REFRESH.some((endpoint) => url.includes(endpoint));
};

const isTimeoutError = (error: AxiosError<ApiErrorResponse>): boolean => {
  return (
    error.code === 'ECONNABORTED' ||
    error.code === 'ETIMEDOUT' ||
    error.message.toLowerCase().includes('timeout')
  );
};

export const normalizeAxiosError = (error: unknown): NormalizedApiError => {
  if (axios.isCancel(error) || (axios.isAxiosError(error) && error.code === 'ERR_CANCELED')) {
    return {
      kind: 'CANCELLED_ERROR',
      message: 'Request was cancelled.',
      code: axios.isAxiosError(error) ? error.code : 'ERR_CANCELED',
      isCancelled: true,
      originalError: error,
    };
  }

  if (!axios.isAxiosError<ApiErrorResponse>(error)) {
    return {
      kind: 'UNKNOWN_ERROR',
      message: error instanceof Error ? error.message : 'An unexpected error occurred.',
      isCancelled: false,
      originalError: error,
    };
  }

  // HTTP error: server responded with a non-2xx status code
  if (error.response) {
    const { status, data } = error.response;
    return {
      kind: 'HTTP_ERROR',
      message: data?.message || error.message || 'Request failed.',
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
      kind: 'TIMEOUT_ERROR',
      message: 'Request timed out. Please try again.',
      code: error.code,
      isCancelled: false,
      originalError: error,
    };
  }

  // Network error: request was sent but no response was received (e.g. server unreachable, CORS, or offline)
  if (error.request) {
    return {
      kind: 'NETWORK_ERROR',
      message: 'Unable to reach the server. Please try again later.',
      code: error.code,
      isCancelled: false,
      originalError: error,
    };
  }

  return {
    kind: 'UNKNOWN_ERROR',
    message: error.message || 'An unexpected error occurred.',
    code: error.code,
    isCancelled: false,
    originalError: error,
  };
};

export const createResponseErrorInterceptor = (
  axiosInstance: AxiosInstance,
  options: ResponseInterceptorOptions = {},
) => {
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
    const isUnauthorized = error.response.status === 401;

    if (!isUnauthorized || shouldSkipAuthRefresh(originalRequest)) {
      return Promise.reject(normalizeAxiosError(error));
    }

    originalRequest._retry = true;

    try {
      // Use plain axios.post (not axiosInstance) so a 401 from /auth/refresh cannot re-enter this interceptor
      await axios.post(
        API_ENDPOINTS.AUTH.REFRESH,
        undefined,
        {
          baseURL: axiosInstance.defaults.baseURL,
          timeout: axiosInstance.defaults.timeout,
          withCredentials: true,
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
        },
      );

      return axiosInstance(originalRequest);
    } catch (refreshError) {
      const normalizedRefreshError = normalizeAxiosError(refreshError);
      options.onAuthFailure?.();
      return Promise.reject(normalizedRefreshError);
    }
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
