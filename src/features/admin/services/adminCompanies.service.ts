import axiosInstance from '../../../services/api/axios';
import { API_ENDPOINTS } from '../../../services/api/endpoints';
import type { ApiResponse } from '../../../types/api.types';
import type {
  AdminCompaniesQueryParams,
  AdminCompaniesResponseData,
  AdminCompany,
} from '../types/adminCompanies.types';

export const adminCompaniesService = {
  async getCompanies(
    params?: AdminCompaniesQueryParams,
    signal?: AbortSignal,
  ): Promise<ApiResponse<AdminCompaniesResponseData>> {
    const response = await axiosInstance.get<
      ApiResponse<AdminCompaniesResponseData>
    >(API_ENDPOINTS.ADMIN.COMPANIES, { params, signal });
    return response.data;
  },

  async getCompanyById(
    companyId: string,
    signal?: AbortSignal,
  ): Promise<ApiResponse<{ company: AdminCompany }>> {
    const response = await axiosInstance.get<
      ApiResponse<{ company: AdminCompany }>
    >(`${API_ENDPOINTS.ADMIN.COMPANIES}/${encodeURIComponent(companyId)}`, {
      signal,
    });
    return response.data;
  },

  async updateCompanyStatus(
    companyId: string,
    blocked: boolean,
  ): Promise<ApiResponse<{ company: AdminCompany }>> {
    const response = await axiosInstance.patch<
      ApiResponse<{ company: AdminCompany }>
    >(
      `${API_ENDPOINTS.ADMIN.COMPANIES}/${encodeURIComponent(companyId)}/status`,
      { blocked },
    );
    return response.data;
  },

  async deleteCompany(companyId: string): Promise<ApiResponse<null>> {
    const response = await axiosInstance.delete<ApiResponse<null>>(
      `${API_ENDPOINTS.ADMIN.COMPANIES}/${encodeURIComponent(companyId)}`,
    );
    return response.data;
  },
};
