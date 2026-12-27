import { useCallback, useEffect, useMemo } from 'react';
import { useForm, type FieldPath } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ROUTES } from '../../../router/routes';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { clearAuthError } from '../store/authSlice';
import { loginThunk } from '../store/authThunk';
import type { AuthThunkError, LoginFormValues } from '../types/auth.types';

const LOGIN_FIELDS: ReadonlySet<string> = new Set(['email', 'password']);

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  google_session:
    'We could not restore your Google session. Allow cookies and try again.',
  google_failed:
    'Google sign-in failed. If you already registered with email or another provider, please sign in with that method.',
  github_failed:
    'GitHub sign-in failed. Please try again or use another sign-in method.',
};

export const useLogin = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { loading, error, isAuthenticated, user } = useAppSelector(
    (state) => state.auth,
  );

  const oauthError = useMemo(() => {
    const errorCode = searchParams.get('error');
    if (!errorCode) return null;
    return (
      OAUTH_ERROR_MESSAGES[errorCode] ??
      'Social sign-in failed. Please try again.'
    );
  }, [searchParams]);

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
        navigate(ROUTES.HOME, { replace: true });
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
    [dispatch, form, navigate],
  );

  const handleLoginSubmit = form.handleSubmit(onSubmit);

  const clearError = useCallback(() => {
    dispatch(clearAuthError());
    if (searchParams.has('error')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('error');
      setSearchParams(nextParams, { replace: true });
    }
  }, [dispatch, searchParams, setSearchParams]);

  return {
    control: form.control,
    handleLoginSubmit,
    loading,
    error: error ?? oauthError,
    isAuthenticated,
    user,
    clearError,
  };
};
