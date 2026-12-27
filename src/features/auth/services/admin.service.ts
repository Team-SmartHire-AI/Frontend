import api from '../../../services/api/axios';
import { API_ENDPOINTS } from '../../../services/api/endpoints';
import type { ApiResponse } from '../../../types/api.types';
import type { AuthUser, LoginFormValues, LoginResponseData } from '../types/auth.types';

export function isActiveAdmin(user: AuthUser | null) {
  return Boolean(user?.id && user.role === 'ADMIN' && user.status === 'ACTIVE');
}

export const adminService = {
  async login(credentials: LoginFormValues) {
    const { data } = await api.post<ApiResponse<LoginResponseData>>(
      API_ENDPOINTS.ADMIN.LOGIN,
      credentials,
    );
    if (!data.data.accessToken || !isActiveAdmin(data.data.user))
      throw new Error('Access denied');
    return data.data;
  },
  async me(signal: AbortSignal) {
    const { data } = await api.get<ApiResponse<{ user: AuthUser }>>(API_ENDPOINTS.ADMIN.ME, {
      signal,
    });
    return data.data.user;
  },
};
