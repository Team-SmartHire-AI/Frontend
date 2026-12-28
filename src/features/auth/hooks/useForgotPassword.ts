import { useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../router/routes';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { forgotPasswordThunk } from '../store/authThunk';
import {
  clearForgotPasswordMessage,
  clearRecoveryError,
} from '../store/passwordRecoverySlice';

export const useForgotPassword = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { loading, error, forgotPasswordMessage } = useAppSelector(
    (state) => state.passwordRecovery,
  );

  useEffect(() => {
    return () => {
      dispatch(clearRecoveryError());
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
        // Error state is handled by passwordRecoverySlice
      }
    },
    [dispatch, navigate],
  );

  const clearError = useCallback(() => {
    dispatch(clearRecoveryError());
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
