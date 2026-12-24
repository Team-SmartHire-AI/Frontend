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
import type { OtpPurpose } from '../types/auth.types';

interface OtpLocationState {
  email?: string;
  purpose?: OtpPurpose;
}

export const useOtpVerification = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const {
    loading,
    error,
    pendingVerificationEmail,
    pendingVerificationPurpose,
    otpResentMessage,
  } = useAppSelector((state) => state.auth);

  const locationState = location.state as OtpLocationState | null;
  const email = locationState?.email ?? pendingVerificationEmail ?? '';
  const purpose: OtpPurpose =
    locationState?.purpose ?? pendingVerificationPurpose ?? 'EMAIL_VERIFICATION';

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
        const result = await dispatch(
          verifyOtpThunk({
            email: email.trim().toLowerCase(),
            otp: code,
            purpose,
          }),
        ).unwrap();

        if (purpose === 'PASSWORD_RESET' && result.resetToken) {
          navigate(
            `${ROUTES.RESET_PASSWORD}?token=${encodeURIComponent(result.resetToken)}`,
            { replace: true },
          );
          return;
        }

        navigate(ROUTES.LOGIN, {
          replace: true,
          state: { verified: true },
        });
      } catch {
        // Error state is managed by authSlice
      }
    },
    [dispatch, email, navigate, purpose],
  );

  const handleResend = useCallback(() => {
    if (!email) return;
    void dispatch(
      resendOtpThunk({
        email: email.trim().toLowerCase(),
        purpose,
      }),
    );
  }, [dispatch, email, purpose]);

  const handleChangeEmail = useCallback(() => {
    dispatch(clearPendingVerificationEmail());
    dispatch(clearAuthError());
    dispatch(clearOtpResentMessage());
    navigate(
      purpose === 'PASSWORD_RESET' ? ROUTES.FORGOT_PASSWORD : ROUTES.REGISTER,
    );
  }, [dispatch, navigate, purpose]);

  const clearError = useCallback(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  const clearSuccess = useCallback(() => {
    dispatch(clearOtpResentMessage());
  }, [dispatch]);

  return {
    email,
    purpose,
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
