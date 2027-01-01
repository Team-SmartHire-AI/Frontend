import { useCallback, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import {
  clearOrganizationProfileError,
  clearOrganizationProfileSaveError,
  clearOrganizationProfileSuccess,
} from '../store/organizationProfileSlice';
import {
  createOrganizationProfileThunk,
  fetchOrganizationProfileThunk,
  updateOrganizationProfileThunk,
} from '../store/organizationProfileThunk';
import type {
  OrganizationProfile,
  OrganizationProfileFormValues,
} from '../types/organization.types';

interface UseOrganizationProfileOptions {
  skipInitialFetch?: boolean;
}

export const useOrganizationProfile = ({
  skipInitialFetch = false,
}: UseOrganizationProfileOptions = {}) => {
  const dispatch = useAppDispatch();
  const {
    profile,
    verified,
    unavailable,
    loading,
    saving,
    error,
    saveError,
    fieldErrors,
    successMessage,
  } = useAppSelector((state) => state.organizationProfile);

  useEffect(() => {
    if (skipInitialFetch) return;
    const promise = dispatch(fetchOrganizationProfileThunk());
    return () => {
      promise.abort();
    };
  }, [dispatch, skipInitialFetch]);

  const retryFetch = useCallback(() => {
    void dispatch(fetchOrganizationProfileThunk());
  }, [dispatch]);

  const saveProfile = useCallback(
    async (
      values: OrganizationProfileFormValues,
      currentProfile: OrganizationProfile | null,
    ): Promise<boolean> => {
      const trimmedEmployeeCount = values.employeeCount.trim();
      const parsedEmployeeCount = trimmedEmployeeCount
        ? Number(trimmedEmployeeCount)
        : null;
      const trimmedWebsiteUrl = values.websiteUrl.trim();

      const payload = {
        name: values.name,
        shortDescription: values.shortDescription,
        location: values.location,
        industry: values.industry,
        employeeCount: parsedEmployeeCount,
        websiteUrl: trimmedWebsiteUrl || null,
        tags: values.tags,
        about: values.about,
      };

      const action = currentProfile
        ? await dispatch(updateOrganizationProfileThunk(payload))
        : await dispatch(createOrganizationProfileThunk(payload));

      return (
        createOrganizationProfileThunk.fulfilled.match(action) ||
        updateOrganizationProfileThunk.fulfilled.match(action)
      );
    },
    [dispatch],
  );

  const clearError = useCallback(() => {
    dispatch(clearOrganizationProfileError());
  }, [dispatch]);

  const clearSaveError = useCallback(() => {
    dispatch(clearOrganizationProfileSaveError());
  }, [dispatch]);

  const clearSuccess = useCallback(() => {
    dispatch(clearOrganizationProfileSuccess());
  }, [dispatch]);

  return {
    profile,
    verified,
    unavailable,
    loading,
    saving,
    error,
    saveError,
    fieldErrors,
    successMessage,
    retryFetch,
    saveProfile,
    clearError,
    clearSaveError,
    clearSuccess,
  };
};
