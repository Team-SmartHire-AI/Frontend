import { useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { clearAuthError } from '../store/authSlice';
import { loginThunk } from '../store/authThunk';
import type { LoginFormValues } from '../types/auth.types';

export const useLogin = () => {
  const dispatch = useAppDispatch();
  const { loading, error, isAuthenticated, user } = useAppSelector(
    (state) => state.auth,
  );

  const form = useForm<LoginFormValues>({
    defaultValues: {
      email: '',
      password: '',
    },
    mode: 'onBlur',
  });

  const onSubmit = useCallback(
    (values: LoginFormValues) => {
      void dispatch(loginThunk(values));
    },
    [dispatch],
  );

  const handleLoginSubmit = form.handleSubmit(onSubmit);

  const clearError = useCallback(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  return {
    control: form.control,
    handleLoginSubmit,
    loading,
    error,
    isAuthenticated,
    user,
    clearError,
  };
};
