import { useCallback, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../router/routes';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { clearAuthError } from '../store/authSlice';
import { registerThunk } from '../store/authThunk';
import type { RegisterFormValues } from '../types/auth.types';

export const useRegister = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { loading, error } = useAppSelector((state) => state.auth);

  const form = useForm<RegisterFormValues>({
    mode: 'onTouched',
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  });

  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
    };
  }, [dispatch]);

  const onSubmit = useCallback(
    async (values: RegisterFormValues) => {
      try {
        await dispatch(
          registerThunk({
            fullName: values.fullName.trim(),
            email: values.email.trim().toLowerCase(),
            password: values.password,
            role: 'candidate',
          }),
        ).unwrap();

        form.reset();
        navigate(ROUTES.LOGIN, { state: { registered: true } });
      } catch {
        // Rejection state is stored on authSlice.error
      }
    },
    [dispatch, form, navigate],
  );

  const handleRegisterSubmit = form.handleSubmit(onSubmit);

  const clearError = useCallback(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  return {
    control: form.control,
    getValues: form.getValues,
    handleRegisterSubmit,
    loading,
    error,
    clearError,
  };
};
