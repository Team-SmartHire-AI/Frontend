import { CanceledError } from 'axios';
import { sessionSignal } from '../session';
import type { RetryableAxiosRequestConfig } from '../types/axios.types';
import { HTTP_HEADERS } from '../constants/axios.constants';

let accessTokenProvider: (() => string | null) | null = null;

export function registerAccessTokenProvider(provider: () => string | null): void {
  accessTokenProvider = provider;
}

export const currentAccessToken = () => accessTokenProvider?.();

export const requestInterceptor = (
  config: RetryableAxiosRequestConfig,
): RetryableAxiosRequestConfig => {
  config._session ??= sessionSignal();
  if (config._session.aborted) throw new CanceledError('Session ended');
  // Ensure cookies are included in API requests
  config.withCredentials = true;

  // Attach Bearer access token if available in store
  const accessToken = currentAccessToken();
  if (accessToken && !config.headers.has('Authorization')) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
  }

  // Preserve an explicitly configured Accept header
  if (!config.headers.has(HTTP_HEADERS.ACCEPT_KEY)) {
    config.headers.set(HTTP_HEADERS.ACCEPT_KEY, HTTP_HEADERS.APPLICATION_JSON);
  }

  return config;
};

export const requestErrorInterceptor = (error: unknown) => {
  return Promise.reject(error);
};
