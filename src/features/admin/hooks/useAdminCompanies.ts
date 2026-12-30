import { useCallback, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { fetchAdminCompaniesThunk } from '../store/adminCompaniesThunk';
import type { AdminCompanyTab } from '../types/adminCompanies.types';

export interface UseAdminCompaniesParams {
  tab: AdminCompanyTab;
  search?: string;
  page: number;
  limit?: number;
}

export const useAdminCompanies = ({
  tab,
  search,
  page,
  limit = 20,
}: UseAdminCompaniesParams) => {
  const dispatch = useAppDispatch();
  const { companies, stats, pagination, loading, unavailable, error } =
    useAppSelector((state) => state.adminCompanies);

  useEffect(() => {
    const promise = dispatch(
      fetchAdminCompaniesThunk({
        tab,
        ...(search ? { search } : {}),
        page,
        limit,
      }),
    );
    return () => {
      promise.abort();
    };
  }, [dispatch, tab, search, page, limit]);

  const retryFetch = useCallback(() => {
    void dispatch(
      fetchAdminCompaniesThunk({
        tab,
        ...(search ? { search } : {}),
        page,
        limit,
      }),
    );
  }, [dispatch, tab, search, page, limit]);

  return {
    companies,
    stats,
    pagination,
    loading,
    unavailable,
    error,
    retryFetch,
  };
};
