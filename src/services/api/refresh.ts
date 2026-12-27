import type { AxiosInstance } from 'axios';
import type { ApiResponse } from '../../types/api.types';
import type { LoginResponseData } from '../../features/auth/types/auth.types';
import { API_ENDPOINTS } from './endpoints';

type Session = ApiResponse<LoginResponseData>;
const pending = new WeakMap<AxiosInstance, Promise<Session>>();

// Bootstrap and 401 retries share one rotation per client, including its failure.
export function refreshSession(client: AxiosInstance): Promise<Session> {
  const current = pending.get(client);
  if (current) return current;
  const request = client
    .post<Session>(API_ENDPOINTS.AUTH.REFRESH)
    .then(({ data }) => {
      if (!data?.data?.accessToken || !data.data.user?.id)
        throw new Error('Invalid refresh response');
      return data;
    })
    .finally(() => pending.delete(client));
  pending.set(client, request);
  return request;
}
