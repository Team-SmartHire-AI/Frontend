import { useCallback, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { fetchAdminCompaniesThunk } from '../store/adminCompaniesThunk';

export const useAdminCompanies = () => {
  const dispatch = useAppDispatch();
  const { companies, stats, loading, unavailable, error } = useAppSelector(
    (state) => state.adminCompanies,
  );

  useEffect(() => {
    const promise = dispatch(fetchAdminCompaniesThunk());
    return () => {
      promise.abort();
    };
  }, [dispatch]);

  const retryFetch = useCallback(() => {
    void dispatch(fetchAdminCompaniesThunk());
  }, [dispatch]);

  return {
    companies,
    stats,
    loading,
    unavailable,
    error,
    retryFetch,
  };
};
