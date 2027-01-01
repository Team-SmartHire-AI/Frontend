import axios, { CanceledError } from 'axios';
import axiosInstance, { notifyAuthFailure, notifyTokenRefreshed } from './axios';
import { AXIOS_CONFIG, HTTP_HEADERS, HTTP_STATUS } from './constants/axios.constants';
import { currentAccessToken } from './interceptors/request.interceptor';
import { normalizeAxiosError } from './interceptors/response.interceptor';
import { isAccessDenied, refreshSession } from './refresh';
import { sessionSignal } from './session';
import type { RetryableAxiosRequestConfig } from './types/axios.types';

const DEFAULT_RECRUITMENT_API_BASE_URL = 'http://localhost:3002';

// recruitment-service authenticates via Bearer JWT and does not allow credentialed CORS.
const recruitmentAxios = axios.create({
  baseURL:
    import.meta.env.VITE_RECRUITMENT_API_BASE_URL?.trim() ||
    DEFAULT_RECRUITMENT_API_BASE_URL,
  timeout: AXIOS_CONFIG.TIMEOUT_MS,
  headers: {
    [HTTP_HEADERS.CONTENT_TYPE_KEY]: HTTP_HEADERS.APPLICATION_JSON,
    [HTTP_HEADERS.ACCEPT_KEY]: HTTP_HEADERS.APPLICATION_JSON,
  },
  withCredentials: false,
});

recruitmentAxios.interceptors.request.use((config) => {
  const retryable = config as RetryableAxiosRequestConfig;
  retryable._session ??= sessionSignal();
  if (retryable._session.aborted) {
    throw new CanceledError('Session ended');
  }

  retryable.withCredentials = false;

  const accessToken = currentAccessToken();
  if (accessToken && !retryable.headers.has('Authorization')) {
    retryable.headers.set('Authorization', `Bearer ${accessToken}`);
  }

  if (!retryable.headers.has(HTTP_HEADERS.ACCEPT_KEY)) {
    retryable.headers.set(HTTP_HEADERS.ACCEPT_KEY, HTTP_HEADERS.APPLICATION_JSON);
  }

  return retryable;
});

recruitmentAxios.interceptors.response.use(undefined, async (error: unknown) => {
  if (
    axios.isCancel(error) ||
    !axios.isAxiosError(error) ||
    !error.response ||
    !error.config
  ) {
    return Promise.reject(normalizeAxiosError(error));
  }

  const originalRequest = error.config as RetryableAxiosRequestConfig;
  if (
    error.response.status !== HTTP_STATUS.UNAUTHORIZED ||
    originalRequest._retry ||
    originalRequest._skipAuthRefresh
  ) {
    return Promise.reject(normalizeAxiosError(error));
  }

  const session = originalRequest._session ?? sessionSignal();
  if (session.aborted) {
    throw new CanceledError('Session ended');
  }

  originalRequest._retry = true;
  const previousToken = currentAccessToken();

  try {
    const refreshed = await refreshSession(axiosInstance);
    if (session.aborted || currentAccessToken() !== previousToken) {
      throw new CanceledError('Session changed');
    }
    notifyTokenRefreshed(refreshed.data);
    originalRequest.headers.set(
      'Authorization',
      `Bearer ${refreshed.data.accessToken}`,
    );
    return recruitmentAxios(originalRequest);
  } catch (failure) {
    if (
      !session.aborted &&
      currentAccessToken() === previousToken &&
      isAccessDenied(failure)
    ) {
      notifyAuthFailure();
    }
    return Promise.reject(normalizeAxiosError(failure));
  }
});

export default recruitmentAxios;
