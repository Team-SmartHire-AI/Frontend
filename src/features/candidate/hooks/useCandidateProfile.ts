import { useCallback, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import {
  clearCandidateProfileError,
  clearCandidateProfileSaveError,
  clearCandidateProfileSuccess,
} from '../store/candidateProfileSlice';
import {
  createCandidateProfileThunk,
  fetchCandidateProfileThunk,
  updateCandidateProfileThunk,
} from '../store/candidateProfileThunk';
import type {
  CandidateProfile,
  CandidateProfileFormValues,
} from '../types/candidateProfile.types';

interface UseCandidateProfileOptions {
  skipInitialFetch?: boolean;
}

export const useCandidateProfile = ({
  skipInitialFetch = false,
}: UseCandidateProfileOptions = {}) => {
  const dispatch = useAppDispatch();
  const { isAuthenticated, accessToken } = useAppSelector(
    (state) => state.auth,
  );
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
  } = useAppSelector((state) => state.candidateProfile);

  const hasSession = isAuthenticated && Boolean(accessToken);

  useEffect(() => {
    if (skipInitialFetch || !hasSession) return;
    const promise = dispatch(fetchCandidateProfileThunk());
    return () => {
      promise.abort();
    };
  }, [dispatch, hasSession, skipInitialFetch]);

  const retryFetch = useCallback(() => {
    if (!hasSession) return;
    void dispatch(fetchCandidateProfileThunk());
  }, [dispatch, hasSession]);

  const saveProfile = useCallback(
    async (
      values: CandidateProfileFormValues,
      currentProfile: CandidateProfile | null,
    ): Promise<boolean> => {
      const trimmedName = values.name.trim();
      const payload = {
        ...(trimmedName ? { name: trimmedName } : {}),
        headline: values.headline.trim() || null,
        phone: values.phone.trim() || null,
        location: values.location.trim() || null,
        dateOfBirth: values.dateOfBirth.trim() || null,
        portfolioUrl: values.portfolioUrl.trim() || null,
        linkedinUrl: values.linkedinUrl.trim() || null,
        githubUrl: values.githubUrl.trim() || null,
        about: values.about.trim() || null,
      };

      const action = currentProfile
        ? await dispatch(updateCandidateProfileThunk(payload))
        : await dispatch(createCandidateProfileThunk(payload));

      return (
        createCandidateProfileThunk.fulfilled.match(action) ||
        updateCandidateProfileThunk.fulfilled.match(action)
      );
    },
    [dispatch],
  );

  const clearError = useCallback(() => {
    dispatch(clearCandidateProfileError());
  }, [dispatch]);

  const clearSaveError = useCallback(() => {
    dispatch(clearCandidateProfileSaveError());
  }, [dispatch]);

  const clearSuccess = useCallback(() => {
    dispatch(clearCandidateProfileSuccess());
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
