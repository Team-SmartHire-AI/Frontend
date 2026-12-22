import axiosInstance from '../../../services/api/axios';
import { API_ENDPOINTS } from '../../../services/api/endpoints';
import type { ApiResponse } from '../../../types/api.types';
import type {
  LoginFormValues,
  LoginResponseData,
  RecruiterRegisterPayload,
  RecruiterRegisterResponseData,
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

  async registerRecruiter(
    payload: RecruiterRegisterPayload,
  ): Promise<ApiResponse<RecruiterRegisterResponseData>> {
    const response = await axiosInstance.post<
      ApiResponse<RecruiterRegisterResponseData>
    >(API_ENDPOINTS.AUTH.REGISTER, payload);
    return response.data;
  },
};
