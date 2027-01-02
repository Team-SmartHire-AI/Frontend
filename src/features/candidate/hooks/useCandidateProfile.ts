import { useCallback, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import {
  clearCandidateProfileError,
  clearCandidateProfileSaveError,
  clearCandidateProfileSuccess,
} from '../store/candidateProfileSlice';
import {
  addEducationThunk,
  addExperienceThunk,
  createCandidateProfileThunk,
  deleteEducationThunk,
  deleteExperienceThunk,
  fetchCandidateProfileThunk,
  updateCandidateProfileThunk,
  updateEducationThunk,
  updateExperienceThunk,
} from '../store/candidateProfileThunk';
import type {
  CandidateProfile,
  CandidateProfileFormValues,
  SaveCandidateEducationPayload,
  SaveCandidateExperiencePayload,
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
    timelineFieldErrors,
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

  const saveSkills = useCallback(
    async (
      skills: string[],
      currentProfile: CandidateProfile | null,
    ): Promise<boolean> => {
      const action = currentProfile?.id
        ? await dispatch(updateCandidateProfileThunk({ skills }))
        : await dispatch(createCandidateProfileThunk({ skills }));

      return (
        createCandidateProfileThunk.fulfilled.match(action) ||
        updateCandidateProfileThunk.fulfilled.match(action)
      );
    },
    [dispatch],
  );

  const saveExperience = useCallback(
    async (
      payload: SaveCandidateExperiencePayload,
      experienceId?: string,
    ): Promise<boolean> => {
      const action = experienceId
        ? await dispatch(updateExperienceThunk({ id: experienceId, payload }))
        : await dispatch(addExperienceThunk(payload));

      return (
        addExperienceThunk.fulfilled.match(action) ||
        updateExperienceThunk.fulfilled.match(action)
      );
    },
    [dispatch],
  );

  const deleteExperience = useCallback(
    async (experienceId: string): Promise<boolean> => {
      const action = await dispatch(deleteExperienceThunk(experienceId));
      return deleteExperienceThunk.fulfilled.match(action);
    },
    [dispatch],
  );

  const saveEducation = useCallback(
    async (
      payload: SaveCandidateEducationPayload,
      educationId?: string,
    ): Promise<boolean> => {
      const action = educationId
        ? await dispatch(updateEducationThunk({ id: educationId, payload }))
        : await dispatch(addEducationThunk(payload));

      return (
        addEducationThunk.fulfilled.match(action) ||
        updateEducationThunk.fulfilled.match(action)
      );
    },
    [dispatch],
  );

  const deleteEducation = useCallback(
    async (educationId: string): Promise<boolean> => {
      const action = await dispatch(deleteEducationThunk(educationId));
      return deleteEducationThunk.fulfilled.match(action);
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
    timelineFieldErrors,
    successMessage,
    retryFetch,
    saveProfile,
    saveSkills,
    saveExperience,
    deleteExperience,
    saveEducation,
    deleteEducation,
    clearError,
    clearSaveError,
    clearSuccess,
  };
};
