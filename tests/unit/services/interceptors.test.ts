import { AxiosError, AxiosHeaders, CanceledError } from 'axios';
import { afterEach, expect, it } from 'vitest';
import {
  registerAccessTokenProvider,
  requestInterceptor,
} from '../../../src/services/api/interceptors/request.interceptor';
import { normalizeAxiosError } from '../../../src/services/api/interceptors/response.interceptor';
import {
  API_ERROR_KINDS,
  AXIOS_ERROR_CODES,
  HTTP_HEADERS,
} from '../../../src/services/api/constants/axios.constants';

afterEach(() => registerAccessTokenProvider(() => null));

it('uses credentials and supplies JSON defaults without a bearer for a guest', () => {
  const config = requestInterceptor({ headers: new AxiosHeaders() });
  expect(config.withCredentials).toBe(true);
  expect(config.headers.get('Accept')).toBe(HTTP_HEADERS.APPLICATION_JSON);
  expect(config.headers.has('Authorization')).toBe(false);
});

it('reads the latest token and preserves explicitly supplied headers', () => {
  let token = crypto.randomUUID();
  registerAccessTokenProvider(() => token);
  const initial = token;
  const first = requestInterceptor({ headers: new AxiosHeaders({ Accept: 'text/plain' }) });
  expect(first.headers.get('Authorization')).toBe('Bearer ' + token);
  token = crypto.randomUUID();
  expect(requestInterceptor(first).headers.get('Authorization')).toBe('Bearer ' + initial);
  expect(first.headers.get('Accept')).toBe('text/plain');
  expect(
    requestInterceptor({ headers: new AxiosHeaders() }).headers.get('Authorization'),
  ).toBe('Bearer ' + token);
});

it('distinguishes cancellation, timeout and network failures', () => {
  expect(normalizeAxiosError(new CanceledError()).isCancelled).toBe(true);
  expect(
    normalizeAxiosError(new AxiosError('timeout', AXIOS_ERROR_CODES.TIMEOUT_EXCEEDED)).kind,
  ).toBe(API_ERROR_KINDS.TIMEOUT);
  expect(normalizeAxiosError(new AxiosError('offline', undefined, undefined, {})).kind).toBe(
    API_ERROR_KINDS.NETWORK,
  );
});
