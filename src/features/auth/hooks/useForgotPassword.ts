import { useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../router/routes';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import {
  clearAuthError,
  clearForgotPasswordMessage,
} from '../store/authSlice';
import { forgotPasswordThunk } from '../store/authThunk';

export const useForgotPassword = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { loading, error, forgotPasswordMessage } = useAppSelector(
    (state) => state.auth,
  );

  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
      dispatch(clearForgotPasswordMessage());
    };
  }, [dispatch]);

  const handleForgotPassword = useCallback(
    async (email: string) => {
      const normalizedEmail = email.trim().toLowerCase();
      try {
        await dispatch(
          forgotPasswordThunk({
            email: normalizedEmail,
          }),
        ).unwrap();

        navigate(ROUTES.VERIFY_OTP, {
          state: { email: normalizedEmail, purpose: 'PASSWORD_RESET' },
        });
      } catch {
        // Error state is handled by authSlice
      }
    },
    [dispatch, navigate],
  );

  const clearError = useCallback(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  const clearSuccess = useCallback(() => {
    dispatch(clearForgotPasswordMessage());
  }, [dispatch]);

  return {
    loading,
    error,
    successMessage: forgotPasswordMessage,
    handleForgotPassword,
    clearError,
    clearSuccess,
  };
};
