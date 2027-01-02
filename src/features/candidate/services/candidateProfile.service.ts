import axiosInstance from '../../../services/api/axios';
import { API_ENDPOINTS } from '../../../services/api/endpoints';
import type { ApiResponse } from '../../../types/api.types';
import type {
  CandidateEducation,
  CandidateExperience,
  CandidateProfile,
  CandidateProfileResponseData,
  SaveCandidateEducationPayload,
  SaveCandidateExperiencePayload,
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

  async addExperience(
    payload: SaveCandidateExperiencePayload,
    signal?: AbortSignal,
  ): Promise<ApiResponse<{ experience: CandidateExperience }>> {
    const response = await axiosInstance.post<
      ApiResponse<{ experience: CandidateExperience }>
    >(API_ENDPOINTS.CANDIDATE.EXPERIENCES, payload, { signal });
    return response.data;
  },

  async updateExperience(
    experienceId: string,
    payload: SaveCandidateExperiencePayload,
    signal?: AbortSignal,
  ): Promise<ApiResponse<{ experience: CandidateExperience }>> {
    const response = await axiosInstance.patch<
      ApiResponse<{ experience: CandidateExperience }>
    >(`${API_ENDPOINTS.CANDIDATE.EXPERIENCES}/${experienceId}`, payload, {
      signal,
    });
    return response.data;
  },

  async deleteExperience(
    experienceId: string,
    signal?: AbortSignal,
  ): Promise<ApiResponse<null>> {
    const response = await axiosInstance.delete<ApiResponse<null>>(
      `${API_ENDPOINTS.CANDIDATE.EXPERIENCES}/${experienceId}`,
      { signal },
    );
    return response.data;
  },

  async addEducation(
    payload: SaveCandidateEducationPayload,
    signal?: AbortSignal,
  ): Promise<ApiResponse<{ education: CandidateEducation }>> {
    const response = await axiosInstance.post<
      ApiResponse<{ education: CandidateEducation }>
    >(API_ENDPOINTS.CANDIDATE.EDUCATIONS, payload, { signal });
    return response.data;
  },

  async updateEducation(
    educationId: string,
    payload: SaveCandidateEducationPayload,
    signal?: AbortSignal,
  ): Promise<ApiResponse<{ education: CandidateEducation }>> {
    const response = await axiosInstance.patch<
      ApiResponse<{ education: CandidateEducation }>
    >(`${API_ENDPOINTS.CANDIDATE.EDUCATIONS}/${educationId}`, payload, {
      signal,
    });
    return response.data;
  },

  async deleteEducation(
    educationId: string,
    signal?: AbortSignal,
  ): Promise<ApiResponse<null>> {
    const response = await axiosInstance.delete<ApiResponse<null>>(
      `${API_ENDPOINTS.CANDIDATE.EDUCATIONS}/${educationId}`,
      { signal },
    );
    return response.data;
  },
};
