import { useCallback, useEffect } from 'react';
import { useForm, type FieldPath } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../router/routes';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { clearAuthError } from '../store/authSlice';
import { registerThunk } from '../store/authThunk';
import type { AuthThunkError, RegisterFormValues } from '../types/auth.types';

const REGISTER_FIELDS: ReadonlySet<string> = new Set([
  'fullName',
  'email',
  'password',
  'confirmPassword',
  'acceptTerms',
]);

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
      const normalizedEmail = values.email.trim().toLowerCase();
      try {
        await dispatch(
          registerThunk({
            fullName: values.fullName.trim(),
            email: normalizedEmail,
            password: values.password,
            role: 'candidate',
          }),
        ).unwrap();

        form.reset();
        navigate(ROUTES.VERIFY_OTP, {
          replace: true,
          state: { email: normalizedEmail, purpose: 'EMAIL_VERIFICATION' },
        });
      } catch (rejected) {
        const authError = rejected as AuthThunkError | undefined;
        if (authError?.fieldErrors) {
          for (const [field, message] of Object.entries(authError.fieldErrors)) {
            if (REGISTER_FIELDS.has(field)) {
              form.setError(field as FieldPath<RegisterFormValues>, {
                type: 'server',
                message,
              });
            }
          }
        }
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
