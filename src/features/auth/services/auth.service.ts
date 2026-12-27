import axiosInstance from '../../../services/api/axios';
import { API_ENDPOINTS } from '../../../services/api/endpoints';
import type { ApiResponse } from '../../../types/api.types';
import type {
  LoginFormValues,
  LoginResponseData,
  RecruiterRegisterPayload,
  RecruiterRegisterResponseData,
  ResendOtpPayload,
  VerifyOtpPayload,
  VerifyOtpResponseData,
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

  async registerRecruiter(
    payload: RecruiterRegisterPayload,
  ): Promise<ApiResponse<RecruiterRegisterResponseData>> {
    const response = await axiosInstance.post<
      ApiResponse<RecruiterRegisterResponseData>
    >(API_ENDPOINTS.AUTH.RECRUITER_REGISTER, payload);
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

  async verifyOtp(
    payload: VerifyOtpPayload,
  ): Promise<ApiResponse<VerifyOtpResponseData>> {
    const response = await axiosInstance.post<
      ApiResponse<VerifyOtpResponseData>
    >(API_ENDPOINTS.AUTH.VERIFY_OTP, payload);
    return response.data;
  },

  async resendOtp(payload: ResendOtpPayload): Promise<ApiResponse<null>> {
    const response = await axiosInstance.post<ApiResponse<null>>(
      API_ENDPOINTS.AUTH.RESEND_OTP,
      payload,
    );
    return response.data;
  },

  async logout(): Promise<void> {
    await axiosInstance.post(API_ENDPOINTS.AUTH.LOGOUT);
  },

  async refresh(): Promise<ApiResponse<LoginResponseData>> {
    const response = await axiosInstance.post<ApiResponse<LoginResponseData>>(
      API_ENDPOINTS.AUTH.REFRESH,
    );
    return response.data;
  },

  getOAuthUrl(provider: 'google' | 'github'): string {
    const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').replace(
      /\/+$/,
      '',
    );
    const path =
      provider === 'google'
        ? API_ENDPOINTS.AUTH.GOOGLE
        : API_ENDPOINTS.AUTH.GITHUB;
    return `${baseUrl}${path}`;
  },
};
