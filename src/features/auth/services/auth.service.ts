import axiosInstance from '../../../services/api/axios';
import { API_ENDPOINTS } from '../../../services/api/endpoints';
import type { ApiResponse } from '../../../types/api.types';
import type { LoginFormValues, LoginResponseData } from '../types/auth.types';

export const authService = {
  async login(
    credentials: LoginFormValues,
  ): Promise<ApiResponse<LoginResponseData>> {
    const response = await axiosInstance.post<ApiResponse<LoginResponseData>>(
      API_ENDPOINTS.AUTH.LOGIN,
      credentials,
    );
    return response.data;
  },
};
