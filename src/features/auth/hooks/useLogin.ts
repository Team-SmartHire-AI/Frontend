import { useCallback, useEffect } from 'react';
import { useForm, type FieldPath } from 'react-hook-form';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { clearAuthError } from '../store/authSlice';
import { loginThunk } from '../store/authThunk';
import type { AuthThunkError, LoginFormValues } from '../types/auth.types';

const LOGIN_FIELDS: ReadonlySet<string> = new Set(['email', 'password']);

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

  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
    };
  }, [dispatch]);

  const onSubmit = useCallback(
    async (values: LoginFormValues) => {
      try {
        await dispatch(
          loginThunk({
            email: values.email.trim().toLowerCase(),
            password: values.password,
          }),
        ).unwrap();
      } catch (rejected) {
        const authError = rejected as AuthThunkError | undefined;
        if (authError?.fieldErrors) {
          for (const [field, message] of Object.entries(authError.fieldErrors)) {
            if (LOGIN_FIELDS.has(field)) {
              form.setError(field as FieldPath<LoginFormValues>, {
                type: 'server',
                message,
              });
            }
          }
        }
      }
    },
    [dispatch, form],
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
