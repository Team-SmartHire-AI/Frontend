import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ROUTES } from '../../../router/routes';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { resetPasswordThunk } from '../store/authThunk';
import {
  clearPasswordRecoveryState,
  clearRecoveryError,
} from '../store/passwordRecoverySlice';

interface ResetPasswordLocationState {
  resetToken?: string;
}

export const useResetPassword = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { loading, error, resetToken } = useAppSelector(
    (state) => state.passwordRecovery,
  );
  const [tokenError, setTokenError] = useState<string | null>(null);

  const locationState = location.state as ResetPasswordLocationState | null;
  const routeToken =
    typeof locationState?.resetToken === 'string'
      ? locationState.resetToken.trim()
      : '';
  const queryToken = searchParams.get('token')?.trim() ?? '';
  const token = resetToken?.trim() || routeToken || queryToken;

  useEffect(() => {
    return () => {
      dispatch(clearRecoveryError());
    };
  }, [dispatch]);

  const handleResetPassword = useCallback(
    async (newPassword: string) => {
      if (!token) {
        setTokenError(
          'Invalid or missing password reset token. Please request a new reset code.',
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

        navigate(ROUTES.LOGIN, { replace: true });
      } catch {
        // Rejection state is managed by passwordRecoverySlice
      }
    },
    [dispatch, navigate, token],
  );

  const clearError = useCallback(() => {
    setTokenError(null);
    dispatch(clearRecoveryError());
  }, [dispatch]);

  const cancelRecovery = useCallback(() => {
    dispatch(clearPasswordRecoveryState());
  }, [dispatch]);

  return {
    loading,
    error: tokenError ?? error,
    handleResetPassword,
    clearError,
    cancelRecovery,
  };
};
