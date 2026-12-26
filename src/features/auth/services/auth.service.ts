import axiosInstance from '../../../services/api/axios';
import { API_ENDPOINTS } from '../../../services/api/endpoints';
import type { ApiResponse } from '../../../types/api.types';
import type {
  LoginFormValues,
  LoginResponseData,
  RegisterPayload,
  RegisterResponseData,
} from '../types/auth.types';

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

  async register(
    payload: RegisterPayload,
  ): Promise<ApiResponse<RegisterResponseData>> {
    const response = await axiosInstance.post<ApiResponse<RegisterResponseData>>(
      API_ENDPOINTS.AUTH.REGISTER,
      payload,
    );
    return response.data;
  },
};
