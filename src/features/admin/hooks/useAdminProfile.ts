import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../router/routes';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { logoutThunk } from '../../auth';
import {
  clearAdminProfileError,
  clearAdminProfileSuccess,
} from '../store/adminProfileSlice';
import {
  fetchAdminProfileThunk,
  updateAdminProfileThunk,
} from '../store/adminProfileThunk';
import type { AdminProfileFormValues } from '../types/adminProfile.types';

export const useAdminProfile = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const {
    profile,
    verified,
    unavailable,
    loading,
    updating,
    error,
    successMessage,
  } = useAppSelector((state) => state.adminProfile);
  const { user: authUser } = useAppSelector((state) => state.auth);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const form = useForm<AdminProfileFormValues>({
    defaultValues: {
      name: profile?.name ?? '',
    },
    mode: 'onBlur',
  });

  const { reset, handleSubmit, control } = form;

  useEffect(() => {
    const promise = dispatch(fetchAdminProfileThunk());
    return () => {
      promise.abort();
    };
  }, [dispatch]);

  useEffect(() => {
    if (profile) {
      reset({ name: profile.name });
    }
  }, [profile, reset]);

  const retryFetch = useCallback(() => {
    void dispatch(fetchAdminProfileThunk());
  }, [dispatch]);

  const onSubmit = useCallback(
    async (values: AdminProfileFormValues) => {
      try {
        await dispatch(
          updateAdminProfileThunk({
            name: values.name.trim(),
          }),
        ).unwrap();
      } catch {
        // Error state is handled by adminProfileSlice
      }
    },
    [dispatch],
  );

  const handleProfileSubmit = handleSubmit(onSubmit);

  const handleAvatarChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setAvatarPreview(reader.result);
        }
      };
      reader.readAsDataURL(file);
    },
    [],
  );

  const handleResetPassword = useCallback(async () => {
    const email = profile?.email ?? authUser?.email ?? '';
    await dispatch(logoutThunk());
    navigate(ROUTES.FORGOT_PASSWORD, {
      state: { email },
      replace: true,
    });
  }, [authUser?.email, dispatch, navigate, profile?.email]);

  const clearError = useCallback(() => {
    dispatch(clearAdminProfileError());
  }, [dispatch]);

  const clearSuccess = useCallback(() => {
    dispatch(clearAdminProfileSuccess());
  }, [dispatch]);

  return {
    profile,
    verified,
    unavailable,
    loading,
    updating,
    error,
    successMessage,
    avatarPreview,
    control,
    handleProfileSubmit,
    handleAvatarChange,
    handleResetPassword,
    retryFetch,
    clearError,
    clearSuccess,
  };
};
