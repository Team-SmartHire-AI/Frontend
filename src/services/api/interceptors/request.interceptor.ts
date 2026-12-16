import type { InternalAxiosRequestConfig } from 'axios';

export const requestInterceptor = (
  config: InternalAxiosRequestConfig,
): InternalAxiosRequestConfig => {
  // Ensure cookies are included in API requests
  config.withCredentials = true;

  // Preserve an explicitly configured Accept header
  if (!config.headers.has('Accept')) {
    config.headers.set('Accept', 'application/json');
  }

  return config;
};

export const requestErrorInterceptor = (error: unknown) => {
  return Promise.reject(error);
};