import type { InternalAxiosRequestConfig } from 'axios';
import { HTTP_HEADERS } from '../constants/axios.constants';

export const requestInterceptor = (
  config: InternalAxiosRequestConfig,
): InternalAxiosRequestConfig => {
  // Ensure cookies are included in API requests
  config.withCredentials = true;

  // Preserve an explicitly configured Accept header
  if (!config.headers.has(HTTP_HEADERS.ACCEPT_KEY)) {
    config.headers.set(HTTP_HEADERS.ACCEPT_KEY, HTTP_HEADERS.APPLICATION_JSON);
  }

  return config;
};

export const requestErrorInterceptor = (error: unknown) => {
  return Promise.reject(error);
};