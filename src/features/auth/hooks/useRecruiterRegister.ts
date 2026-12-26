import { useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../router/routes';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { clearAuthError } from '../store/authSlice';
import { registerRecruiterThunk } from '../store/authThunk';
import type { RecruiterRegisterFormValues } from '../types/auth.types';

export const useRecruiterRegister = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { loading, error, user } = useAppSelector((state) => state.auth);

  const form = useForm<RecruiterRegisterFormValues>({
    defaultValues: {
      companyName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
    mode: 'onSubmit',
  });

  const onSubmit = useCallback(
    async (values: RecruiterRegisterFormValues) => {
      const normalizedEmail = values.email.trim().toLowerCase();
      try {
        await dispatch(
          registerRecruiterThunk({
            companyName: values.companyName.trim(),
            email: normalizedEmail,
            password: values.password,
          }),
        ).unwrap();
        navigate(ROUTES.VERIFY_EMAIL, {
          replace: true,
          state: {
            email: normalizedEmail,
            from: ROUTES.RECRUITER_REGISTER,
          },
        });
      } catch {
        // Error state is handled by authSlice
      }
    },
    [dispatch, navigate],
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
    user,
    clearError,
  };
};
