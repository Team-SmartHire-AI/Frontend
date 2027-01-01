import axiosInstance from '../../../services/api/axios';
import { API_ENDPOINTS } from '../../../services/api/endpoints';
import type { ApiResponse } from '../../../types/api.types';
import type {
  OrganizationProfile,
  OrganizationProfileResponseData,
  SaveOrganizationProfilePayload,
  UpdateOrganizationProfilePayload,
} from '../types/organization.types';

type RawOrganizationProfileData =
  | OrganizationProfileResponseData
  | OrganizationProfile
  | null;

export function unwrapOrganizationProfile(
  data: RawOrganizationProfileData,
): OrganizationProfile | null {
  if (!data) return null;
  if ('profile' in data) {
    return data.profile ?? null;
  }
  return data;
}

export const organizationProfileService = {
  async getProfile(
    signal?: AbortSignal,
  ): Promise<ApiResponse<RawOrganizationProfileData>> {
    const response = await axiosInstance.get<
      ApiResponse<RawOrganizationProfileData>
    >(API_ENDPOINTS.ORGANIZATION.PROFILE, { signal });
    return response.data;
  },

  async createProfile(
    payload: SaveOrganizationProfilePayload,
    signal?: AbortSignal,
  ): Promise<ApiResponse<RawOrganizationProfileData>> {
    const response = await axiosInstance.post<
      ApiResponse<RawOrganizationProfileData>
    >(API_ENDPOINTS.ORGANIZATION.PROFILE, payload, { signal });
    return response.data;
  },

  async updateProfile(
    payload: UpdateOrganizationProfilePayload,
    signal?: AbortSignal,
  ): Promise<ApiResponse<RawOrganizationProfileData>> {
    const response = await axiosInstance.patch<
      ApiResponse<RawOrganizationProfileData>
    >(API_ENDPOINTS.ORGANIZATION.PROFILE, payload, { signal });
    return response.data;
  },
};
