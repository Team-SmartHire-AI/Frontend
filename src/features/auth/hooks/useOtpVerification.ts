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
import { clearAuthError, logout } from '../store/authSlice';
import { resendOtpThunk, verifyOtpThunk } from '../store/authThunk';

const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 30;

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
  const { loading, error, user } = useAppSelector((state) => state.auth);

  const routeEmail =
    typeof (location.state as { email?: unknown } | null)?.email === 'string'
      ? (location.state as { email: string }).email
      : '';
  const email = user?.email ?? routeEmail;
  const maskedEmail = email ? maskEmail(email) : '';

  const [digits, setDigits] = useState<string[]>(
    Array.from({ length: OTP_LENGTH }, () => ''),
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(
    RESEND_COOLDOWN_SECONDS,
  );
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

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
      try {
        await dispatch(verifyOtpThunk({ email, otp })).unwrap();
        navigate(ROUTES.LOGIN, { replace: true });
      } catch {
        // Error state is handled by authSlice
      }
    },
    [digits, dispatch, email, navigate],
  );

  const handleResendCode = useCallback(() => {
    if (secondsLeft > 0 || !email) {
      return;
    }
    setSecondsLeft(RESEND_COOLDOWN_SECONDS);
    void dispatch(resendOtpThunk({ email }));
  }, [dispatch, email, secondsLeft]);

  const clearError = useCallback(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  const handleChangeEmail = useCallback(() => {
    const fromRoute =
      typeof (location.state as { from?: unknown } | null)?.from === 'string'
        ? (location.state as { from: string }).from
        : null;

    dispatch(logout());

    if (fromRoute) {
      navigate(fromRoute, { replace: true });
      return;
    }

    navigate(ROUTES.RECRUITER_REGISTER, { replace: true });
  }, [dispatch, location.state, navigate]);

  const formattedCountdown = `00:${String(secondsLeft).padStart(2, '0')}`;

  return {
    digits,
    inputRefs,
    maskedEmail,
    hasEmail: Boolean(email),
    validationError,
    secondsLeft,
    formattedCountdown,
    loading,
    error,
    handleDigitChange,
    handleKeyDown,
    handlePaste,
    handleVerifySubmit,
    handleResendCode,
    handleChangeEmail,
    clearError,
  };
};
