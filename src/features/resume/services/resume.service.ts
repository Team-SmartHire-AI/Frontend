import axiosInstance from '../../../services/api/axios';
import { API_ENDPOINTS } from '../../../services/api/endpoints';
import type { ApiResponse } from '../../../types/api.types';
import type {
  ResumeItem,
  ResumeListData,
  ResumeRules,
} from '../types/resume.types';
import { buildResumeFormData } from '../utils/resumeFormData';

export const resumeService = {
  async getRules(
    signal?: AbortSignal,
  ): Promise<ApiResponse<{ rules: ResumeRules }>> {
    const response = await axiosInstance.get<
      ApiResponse<{ rules: ResumeRules }>
    >(API_ENDPOINTS.RESUMES.RULES, { signal });
    return response.data;
  },

  async listResumes(signal?: AbortSignal): Promise<ApiResponse<ResumeListData>> {
    const response = await axiosInstance.get<ApiResponse<ResumeListData>>(
      API_ENDPOINTS.RESUMES.BASE,
      { signal },
    );
    return response.data;
  },

  async uploadResume(
    file: File,
    signal?: AbortSignal,
  ): Promise<ApiResponse<{ resume: ResumeItem }>> {
    const response = await axiosInstance.post<
      ApiResponse<{ resume: ResumeItem }>
    >(API_ENDPOINTS.RESUMES.BASE, buildResumeFormData(file), {
      headers: { 'Content-Type': 'multipart/form-data' },
      signal,
    });
    return response.data;
  },

  async replaceResume(
    resumeId: string,
    file: File,
    signal?: AbortSignal,
  ): Promise<ApiResponse<{ resume: ResumeItem }>> {
    const response = await axiosInstance.put<
      ApiResponse<{ resume: ResumeItem }>
    >(API_ENDPOINTS.RESUMES.BY_ID(resumeId), buildResumeFormData(file), {
      headers: { 'Content-Type': 'multipart/form-data' },
      signal,
    });
    return response.data;
  },

  async activateResume(
    resumeId: string,
    signal?: AbortSignal,
  ): Promise<ApiResponse<{ resume: ResumeItem }>> {
    const response = await axiosInstance.patch<
      ApiResponse<{ resume: ResumeItem }>
    >(API_ENDPOINTS.RESUMES.ACTIVATE(resumeId), undefined, { signal });
    return response.data;
  },

  async deleteResume(
    resumeId: string,
    signal?: AbortSignal,
  ): Promise<ApiResponse<null>> {
    const response = await axiosInstance.delete<ApiResponse<null>>(
      API_ENDPOINTS.RESUMES.BY_ID(resumeId),
      { signal },
    );
    return response.data;
  },

  async downloadResume(resumeId: string, signal?: AbortSignal): Promise<Blob> {
    const response = await axiosInstance.get<Blob>(
      API_ENDPOINTS.RESUMES.DOWNLOAD(resumeId),
      { responseType: 'blob', signal },
    );
    return response.data;
  },
};
