import axiosInstance from '../../../services/api/axios';
import { API_ENDPOINTS } from '../../../services/api/endpoints';
import type { ApiResponse } from '../../../types/api.types';
import type {
  AdminProfile,
  UpdateAdminProfilePayload,
} from '../types/adminProfile.types';

export const adminProfileService = {
  async getProfile(
    signal?: AbortSignal,
  ): Promise<ApiResponse<{ profile: AdminProfile }>> {
    const response = await axiosInstance.get<
      ApiResponse<{ profile: AdminProfile }>
    >(API_ENDPOINTS.ADMIN.PROFILE, { signal });
    return response.data;
  },

  async updateProfile(
    payload: UpdateAdminProfilePayload,
  ): Promise<ApiResponse<{ profile: AdminProfile }>> {
    const response = await axiosInstance.patch<
      ApiResponse<{ profile: AdminProfile }>
    >(API_ENDPOINTS.ADMIN.PROFILE, payload);
    return response.data;
  },
};
