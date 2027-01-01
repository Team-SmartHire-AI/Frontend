import axiosInstance from '../../../services/api/axios';
import { API_ENDPOINTS } from '../../../services/api/endpoints';
import type { ApiResponse } from '../../../types/api.types';
import type {
  CandidateProfile,
  CandidateProfileResponseData,
  SaveCandidateProfilePayload,
  UpdateCandidateProfilePayload,
} from '../types/candidateProfile.types';

type RawCandidateProfileData =
  | CandidateProfileResponseData
  | CandidateProfile
  | null;

export function unwrapCandidateProfile(
  data: RawCandidateProfileData,
): CandidateProfile | null {
  if (!data) return null;
  if ('profile' in data) {
    return data.profile ?? null;
  }
  return data;
}

export const candidateProfileService = {
  async getProfile(
    signal?: AbortSignal,
  ): Promise<ApiResponse<RawCandidateProfileData>> {
    const response = await axiosInstance.get<
      ApiResponse<RawCandidateProfileData>
    >(API_ENDPOINTS.CANDIDATE.PROFILE, { signal });
    return response.data;
  },

  async createProfile(
    payload: SaveCandidateProfilePayload,
    signal?: AbortSignal,
  ): Promise<ApiResponse<RawCandidateProfileData>> {
    const response = await axiosInstance.post<
      ApiResponse<RawCandidateProfileData>
    >(API_ENDPOINTS.CANDIDATE.PROFILE, payload, { signal });
    return response.data;
  },

  async updateProfile(
    payload: UpdateCandidateProfilePayload,
    signal?: AbortSignal,
  ): Promise<ApiResponse<RawCandidateProfileData>> {
    const response = await axiosInstance.patch<
      ApiResponse<RawCandidateProfileData>
    >(API_ENDPOINTS.CANDIDATE.PROFILE, payload, { signal });
    return response.data;
  },
};
