import { useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { clearAuthError } from '../store/authSlice';
import { registerRecruiterThunk } from '../store/authThunk';
import type { RecruiterRegisterFormValues } from '../types/auth.types';

export const useRecruiterRegister = () => {
  const dispatch = useAppDispatch();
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
    (values: RecruiterRegisterFormValues) => {
      void dispatch(
        registerRecruiterThunk({
          companyName: values.companyName.trim(),
          email: values.email.trim().toLowerCase(),
          password: values.password,
        }),
      );
    },
    [dispatch],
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
