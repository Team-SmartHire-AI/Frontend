import axiosInstance from '../../../services/api/axios';
import { API_ENDPOINTS } from '../../../services/api/endpoints';
import type { ApiResponse } from '../../../types/api.types';
import type {
  ForgotPasswordPayload,
  IdentityHealthData,
  LoginFormValues,
  LoginResponseData,
  RecruiterRegisterPayload,
  RecruiterRegisterResponseData,
  RegisterPayload,
  RegisterResponseData,
  ResendOtpPayload,
  ResetPasswordPayload,
  VerifyOtpPayload,
  VerifyOtpResponseData,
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

  async forgotPassword(
    payload: ForgotPasswordPayload,
  ): Promise<ApiResponse<null>> {
    const response = await axiosInstance.post<ApiResponse<null>>(
      API_ENDPOINTS.AUTH.FORGOT_PASSWORD,
      payload,
    );
    return response.data;
  },

  async resetPassword(
    payload: ResetPasswordPayload,
  ): Promise<ApiResponse<LoginResponseData>> {
    const response = await axiosInstance.post<ApiResponse<LoginResponseData>>(
      API_ENDPOINTS.AUTH.RESET_PASSWORD,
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

  async checkIdentityHealth(): Promise<ApiResponse<IdentityHealthData>> {
    const response = await axiosInstance.get<ApiResponse<IdentityHealthData>>(
      API_ENDPOINTS.HEALTH.IDENTITY,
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
