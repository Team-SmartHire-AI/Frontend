export const AXIOS_CONFIG = {
  TIMEOUT_MS: 10000,
} as const;

export const HTTP_HEADERS = {
  ACCEPT_KEY: 'Accept',
  CONTENT_TYPE_KEY: 'Content-Type',
  APPLICATION_JSON: 'application/json',
} as const;

export const HTTP_STATUS = {
  UNAUTHORIZED: 401,
} as const;

export const AXIOS_ERROR_CODES = {
  TIMEOUT_ABORTED: 'ECONNABORTED',
  TIMEOUT_EXCEEDED: 'ETIMEDOUT',
  CANCELLED: 'ERR_CANCELED',
} as const;

export const API_ERROR_KINDS = {
  HTTP: 'HTTP_ERROR',
  TIMEOUT: 'TIMEOUT_ERROR',
  NETWORK: 'NETWORK_ERROR',
  CANCELLED: 'CANCELLED_ERROR',
  UNKNOWN: 'UNKNOWN_ERROR',
} as const;

export const API_ERROR_MESSAGES = {
  CANCELLED: 'Request was cancelled.',
  UNKNOWN: 'An unexpected error occurred.',
  REQUEST_FAILED: 'Request failed.',
  TIMEOUT: 'Request timed out. Please try again.',
  NETWORK: 'Unable to reach the server. Please try again later.',
} as const;
