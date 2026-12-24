import { useCallback, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../router/routes';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import {
  clearAuthError,
  clearOtpResentMessage,
  clearPendingVerificationEmail,
} from '../store/authSlice';
import { resendOtpThunk, verifyOtpThunk } from '../store/authThunk';

export const useOtpVerification = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const {
    loading,
    error,
    pendingVerificationEmail,
    otpResentMessage,
  } = useAppSelector((state) => state.auth);

  const locationEmail =
    (location.state as { email?: string } | null)?.email ?? null;
  const email = locationEmail ?? pendingVerificationEmail ?? '';

  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
      dispatch(clearOtpResentMessage());
    };
  }, [dispatch]);

  const handleVerify = useCallback(
    async (code: string) => {
      if (!email) return;
      try {
        await dispatch(
          verifyOtpThunk({
            email: email.trim().toLowerCase(),
            otp: code,
          }),
        ).unwrap();

        navigate(ROUTES.LOGIN, {
          replace: true,
          state: { verified: true },
        });
      } catch {
        // Error state is managed by authSlice
      }
    },
    [dispatch, email, navigate],
  );

  const handleResend = useCallback(() => {
    if (!email) return;
    void dispatch(
      resendOtpThunk({
        email: email.trim().toLowerCase(),
      }),
    );
  }, [dispatch, email]);

  const handleChangeEmail = useCallback(() => {
    dispatch(clearPendingVerificationEmail());
    dispatch(clearAuthError());
    dispatch(clearOtpResentMessage());
    navigate(ROUTES.REGISTER);
  }, [dispatch, navigate]);

  const clearError = useCallback(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  const clearSuccess = useCallback(() => {
    dispatch(clearOtpResentMessage());
  }, [dispatch]);

  return {
    email,
    loading,
    error,
    successMessage: otpResentMessage,
    handleVerify,
    handleResend,
    handleChangeEmail,
    clearError,
    clearSuccess,
  };
};
