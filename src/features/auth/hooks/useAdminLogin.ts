import { API_ERROR_KINDS, HTTP_STATUS } from '../../../services/api/constants/axios.constants';
import type { NormalizedApiError } from '../../../services/api/types/axios.types';
import { useState, type FormEvent } from 'react';
import { useAppDispatch } from '../../../store/hooks';
import { adminService } from '../services/admin.service';
import { sessionRestored } from '../store/authSlice';
import { ADMIN_LOGIN_MESSAGES, PUBLIC_ADMIN_LOGIN_MESSAGES } from '../constants/adminLogin';

export function loginErrorMessage(error: unknown) {
  const failure = error as Partial<NormalizedApiError> | undefined;
  if (failure?.isCancelled) return '';
  if (failure?.kind === API_ERROR_KINDS.NETWORK) return ADMIN_LOGIN_MESSAGES.NETWORK;
  if (failure?.kind === API_ERROR_KINDS.TIMEOUT) return ADMIN_LOGIN_MESSAGES.TIMEOUT;
  // Only expose messages approved for public display. Avoid leaking account details.
  if (
    failure?.status &&
    failure.message &&
    PUBLIC_ADMIN_LOGIN_MESSAGES[failure.status]?.includes(failure.message)
  ) {
    return failure.message;
  }
  switch (failure?.status) {
    case HTTP_STATUS.BAD_REQUEST:
      return ADMIN_LOGIN_MESSAGES.INVALID_INPUT;
    case HTTP_STATUS.UNAUTHORIZED:
    case HTTP_STATUS.FORBIDDEN:
      return ADMIN_LOGIN_MESSAGES.INVALID_CREDENTIALS;
    case HTTP_STATUS.TOO_MANY_REQUESTS:
      return ADMIN_LOGIN_MESSAGES.RATE_LIMITED;
    default:
      return ADMIN_LOGIN_MESSAGES.UNAVAILABLE;
  }
}

export function useAdminLogin() {
  const dispatch = useAppDispatch();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError('');
    try {
      // Credentials stay out of Redux actions and browser storage.
      const session = await adminService.login({
        email: String(form.get('email')).trim(),
        password: String(form.get('password')),
      });
      dispatch(sessionRestored(session));
    } catch (failure) {
      setError(loginErrorMessage(failure));
    } finally {
      setPending(false);
    }
  }

  return { submit, pending, error };
}
