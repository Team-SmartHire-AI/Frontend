import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../router/routes';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import {
  clearAuthError,
  clearOtpResentMessage,
  clearPendingVerificationEmail,
  logout,
} from '../store/authSlice';
import { resendOtpThunk, verifyOtpThunk } from '../store/authThunk';
import type { OtpPurpose } from '../types/auth.types';

const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 30;

interface OtpLocationState {
  email?: string;
  purpose?: OtpPurpose;
  from?: string;
}

export function maskEmail(email: string): string {
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 0) {
    return trimmed;
  }

  const localPart = trimmed.slice(0, atIndex);
  const domainPart = trimmed.slice(atIndex);

  if (localPart.length <= 2) {
    return `${localPart[0] ?? ''}*${domainPart}`;
  }

  const visiblePrefix = localPart.slice(0, 2);
  const maskedLength = Math.max(localPart.length - 2, 4);
  return `${visiblePrefix}${'*'.repeat(maskedLength)}${domainPart}`;
}

export const useOtpVerification = () => {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const {
    loading,
    error,
    user,
    pendingVerificationEmail,
    pendingVerificationPurpose,
    otpResentMessage,
  } = useAppSelector((state) => state.auth);

  const locationState = location.state as OtpLocationState | null;
  const routeEmail =
    typeof locationState?.email === 'string' ? locationState.email : '';
  const email = routeEmail || pendingVerificationEmail || user?.email || '';
  const maskedEmail = email ? maskEmail(email) : '';
  const explicitPurpose =
    locationState?.purpose ?? pendingVerificationPurpose ?? undefined;
  const purpose: OtpPurpose = explicitPurpose ?? 'EMAIL_VERIFICATION';

  const [digits, setDigits] = useState<string[]>(
    Array.from({ length: OTP_LENGTH }, () => ''),
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(
    RESEND_COOLDOWN_SECONDS,
  );
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
      dispatch(clearOtpResentMessage());
    };
  }, [dispatch]);

  useEffect(() => {
    if (secondsLeft <= 0) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [secondsLeft]);

  const handleDigitChange = useCallback((index: number, rawValue: string) => {
    const cleaned = rawValue.replace(/\D/g, '');
    const digit = cleaned.slice(-1);

    setDigits((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    setValidationError(null);

    if (digit && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  }, []);

  const handleKeyDown = useCallback(
    (index: number, event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Backspace' && !digits[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
      if (event.key === 'ArrowLeft' && index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
      if (event.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
        inputRefs.current[index + 1]?.focus();
      }
    },
    [digits],
  );

  const handlePaste = useCallback((event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = event.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, OTP_LENGTH);

    if (!pasted) {
      return;
    }

    const nextDigits = Array.from(
      { length: OTP_LENGTH },
      (_, idx) => pasted[idx] ?? '',
    );
    setDigits(nextDigits);
    setValidationError(null);

    const focusIndex = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIndex]?.focus();
  }, []);

  const handleVerify = useCallback(
    async (code: string) => {
      if (!email) return;
      try {
        const result = await dispatch(
          verifyOtpThunk({
            email: email.trim().toLowerCase(),
            otp: code,
            ...(explicitPurpose ? { purpose: explicitPurpose } : {}),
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
        // Error state is handled by authSlice
      }
    },
    [dispatch, email, explicitPurpose, navigate, purpose],
  );

  const handleVerifySubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const otp = digits.join('');

      if (otp.length < OTP_LENGTH) {
        setValidationError('Please enter the complete 6-digit verification code');
        return;
      }

      if (!email) {
        setValidationError(
          'Email address is missing. Please register again to receive a code.',
        );
        return;
      }

      setValidationError(null);
      await handleVerify(otp);
    },
    [digits, email, handleVerify],
  );

  const handleResend = useCallback(() => {
    if (!email) return;
    void dispatch(
      resendOtpThunk({
        email: email.trim().toLowerCase(),
        ...(explicitPurpose ? { purpose: explicitPurpose } : {}),
      }),
    );
  }, [dispatch, email, explicitPurpose]);

  const handleResendCode = useCallback(() => {
    if (secondsLeft > 0 || !email) {
      return;
    }
    setSecondsLeft(RESEND_COOLDOWN_SECONDS);
    handleResend();
  }, [email, handleResend, secondsLeft]);

  const clearError = useCallback(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  const clearSuccess = useCallback(() => {
    dispatch(clearOtpResentMessage());
  }, [dispatch]);

  const fromRoute =
    typeof locationState?.from === 'string' ? locationState.from : null;
  const userRole = user?.role;

  const handleChangeEmail = useCallback(() => {
    dispatch(clearPendingVerificationEmail());
    dispatch(clearAuthError());
    dispatch(clearOtpResentMessage());

    if (fromRoute) {
      dispatch(logout());
      navigate(fromRoute, { replace: true });
      return;
    }

    if (purpose === 'PASSWORD_RESET') {
      navigate(ROUTES.FORGOT_PASSWORD);
      return;
    }

    if (userRole === 'RECRUITER') {
      dispatch(logout());
      navigate(ROUTES.RECRUITER_REGISTER, { replace: true });
      return;
    }

    navigate(ROUTES.REGISTER);
  }, [dispatch, fromRoute, navigate, purpose, userRole]);

  const formattedCountdown = `00:${String(secondsLeft).padStart(2, '0')}`;

  return {
    email,
    purpose,
    digits,
    inputRefs,
    maskedEmail,
    hasEmail: Boolean(email),
    validationError,
    secondsLeft,
    formattedCountdown,
    loading,
    error,
    successMessage: otpResentMessage,
    handleDigitChange,
    handleKeyDown,
    handlePaste,
    handleVerify,
    handleVerifySubmit,
    handleResend,
    handleResendCode,
    handleChangeEmail,
    clearError,
    clearSuccess,
  };
};
