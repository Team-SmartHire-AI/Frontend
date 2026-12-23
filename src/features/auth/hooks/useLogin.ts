import { useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../router/routes';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { clearAuthError } from '../store/authSlice';
import { loginThunk } from '../store/authThunk';
import type { LoginFormValues } from '../types/auth.types';

export const useLogin = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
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
    async (values: LoginFormValues) => {
      try {
        await dispatch(
          loginThunk({
            email: values.email.trim().toLowerCase(),
            password: values.password,
          }),
        ).unwrap();
        navigate(ROUTES.HOME, { replace: true });
      } catch {
        // Error state is handled by authSlice
      }
    },
    [dispatch, navigate],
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
