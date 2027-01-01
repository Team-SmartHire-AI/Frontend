import { API_ENDPOINTS } from '../../../services/api/endpoints';
import recruitmentAxios from '../../../services/api/recruitmentAxios';
import type { ApiResponse } from '../../../types/api.types';
import type {
  Job,
  JobListParams,
  JobListResponseData,
  JobPayload,
} from '../types/job.types';

export interface JobApiClient {
  listJobs(
    params?: JobListParams,
    signal?: AbortSignal,
  ): Promise<ApiResponse<JobListResponseData>>;
  getJobById(jobId: string, signal?: AbortSignal): Promise<ApiResponse<Job>>;
  createDraft(
    payload: JobPayload,
    signal?: AbortSignal,
  ): Promise<ApiResponse<Job>>;
  updateJob(
    jobId: string,
    payload: JobPayload,
    signal?: AbortSignal,
  ): Promise<ApiResponse<Job>>;
  publishJob(jobId: string, signal?: AbortSignal): Promise<ApiResponse<Job>>;
  unpublishJob(jobId: string, signal?: AbortSignal): Promise<ApiResponse<Job>>;
  closeJob(jobId: string, signal?: AbortSignal): Promise<ApiResponse<Job>>;
}

export const jobService: JobApiClient = {
  async listJobs(
    params: JobListParams = {},
    signal?: AbortSignal,
  ): Promise<ApiResponse<JobListResponseData>> {
    const query: Record<string, string | number> = {
      page: params.page ?? 1,
      limit: params.limit ?? 10,
    };
    if (params.status) {
      query.status = params.status;
    }
    if (params.search?.trim()) {
      query.search = params.search.trim();
    }

    const response = await recruitmentAxios.get<
      ApiResponse<JobListResponseData>
    >(API_ENDPOINTS.JOBS.BASE, { params: query, signal });
    return response.data;
  },

  async getJobById(
    jobId: string,
    signal?: AbortSignal,
  ): Promise<ApiResponse<Job>> {
    const response = await recruitmentAxios.get<ApiResponse<Job>>(
      API_ENDPOINTS.JOBS.BY_ID(jobId),
      { signal },
    );
    return response.data;
  },

  async createDraft(
    payload: JobPayload,
    signal?: AbortSignal,
  ): Promise<ApiResponse<Job>> {
    const response = await recruitmentAxios.post<ApiResponse<Job>>(
      API_ENDPOINTS.JOBS.BASE,
      payload,
      { signal },
    );
    return response.data;
  },

  async updateJob(
    jobId: string,
    payload: JobPayload,
    signal?: AbortSignal,
  ): Promise<ApiResponse<Job>> {
    const response = await recruitmentAxios.patch<ApiResponse<Job>>(
      API_ENDPOINTS.JOBS.BY_ID(jobId),
      payload,
      { signal },
    );
    return response.data;
  },

  async publishJob(
    jobId: string,
    signal?: AbortSignal,
  ): Promise<ApiResponse<Job>> {
    const response = await recruitmentAxios.patch<ApiResponse<Job>>(
      API_ENDPOINTS.JOBS.PUBLISH(jobId),
      undefined,
      { signal },
    );
    return response.data;
  },

  async unpublishJob(
    jobId: string,
    signal?: AbortSignal,
  ): Promise<ApiResponse<Job>> {
    const response = await recruitmentAxios.patch<ApiResponse<Job>>(
      API_ENDPOINTS.JOBS.UNPUBLISH(jobId),
      undefined,
      { signal },
    );
    return response.data;
  },

  async closeJob(
    jobId: string,
    signal?: AbortSignal,
  ): Promise<ApiResponse<Job>> {
    const response = await recruitmentAxios.patch<ApiResponse<Job>>(
      API_ENDPOINTS.JOBS.CLOSE(jobId),
      undefined,
      { signal },
    );
    return response.data;
  },
};
