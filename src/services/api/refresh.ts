import { sessionSignal } from './session';
import type { AxiosInstance } from 'axios';
import type { ApiResponse } from '../../types/api.types';
import type { AuthUser, LoginResponseData } from '../../features/auth/types/auth.types';
import { API_ENDPOINTS } from './endpoints';
import { currentAccessToken } from './interceptors/request.interceptor';

type Session = ApiResponse<LoginResponseData>;
const pending = new WeakMap<AbortSignal, WeakMap<AxiosInstance, Promise<Session>>>();
let getUser: () => AuthUser | null = () => null;

export function registerSessionUserProvider(provider: typeof getUser) {
  getUser = provider;
}

export class InvalidSession extends Error {}

export function isAccessDenied(error: unknown): boolean {
  return (
    error instanceof InvalidSession ||
    (typeof error === 'object' &&
      error !== null &&
      'status' in error &&
      (error.status === 401 || error.status === 403))
  );
}

// A cookie can change in another tab while this tab still has an older session.
export function refreshSession(client: AxiosInstance): Promise<Session> {
  const signal = sessionSignal();
  let requests = pending.get(signal);
  if (!requests) {
    requests = new WeakMap();
    pending.set(signal, requests);
  }
  const current = requests.get(client);
  if (current) return current;
  const expected = getUser();
  const token = currentAccessToken();
  const request = client
    .post<Session>(API_ENDPOINTS.AUTH.REFRESH, undefined, { signal })
    .then(({ data }) => {
      const user = data?.data?.user;
      if (signal.aborted || currentAccessToken() !== token || getUser()?.id !== expected?.id)
        throw new Error('Session changed during refresh');
      if (
        !data?.data?.accessToken ||
        !user?.id ||
        user.status !== 'ACTIVE' ||
        (token && !expected) ||
        (expected && (expected.id !== user.id || expected.role !== user.role))
      )
        throw new InvalidSession('Unexpected refresh identity');
      return data;
    })
    .finally(() => requests.delete(client));
  requests.set(client, request);
  return request;
}
