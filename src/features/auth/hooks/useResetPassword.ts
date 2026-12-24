import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ROUTES } from '../../../router/routes';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { clearAuthError } from '../store/authSlice';
import { resetPasswordThunk } from '../store/authThunk';

export const useResetPassword = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { loading, error } = useAppSelector((state) => state.auth);
  const [tokenError, setTokenError] = useState<string | null>(null);

  const token = searchParams.get('token')?.trim() ?? '';

  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
    };
  }, [dispatch]);

  const handleResetPassword = useCallback(
    async (newPassword: string) => {
      if (!token) {
        setTokenError(
          'Invalid or missing password reset token. Please request a new reset link.',
        );
        return;
      }

      setTokenError(null);
      try {
        await dispatch(
          resetPasswordThunk({
            token,
            newPassword,
          }),
        ).unwrap();

        navigate(ROUTES.LOGIN, {
          replace: true,
          state: { passwordReset: true },
        });
      } catch {
        // Rejection state is managed by authSlice
      }
    },
    [dispatch, navigate, token],
  );

  const clearError = useCallback(() => {
    setTokenError(null);
    dispatch(clearAuthError());
  }, [dispatch]);

  return {
    loading,
    error: tokenError ?? error,
    handleResetPassword,
    clearError,
  };
};
