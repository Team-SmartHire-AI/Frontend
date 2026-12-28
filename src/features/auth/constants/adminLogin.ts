import { HTTP_STATUS } from '../../../services/api/constants/axios.constants';

export const ADMIN_LOGIN_MESSAGES = {
  NETWORK: 'Unable to connect. Check your internet connection.',
  TIMEOUT: 'Sign-in timed out. Please try again.',
  INVALID_INPUT: 'Check your work email and password format.',
  INVALID_CREDENTIALS: 'Invalid email or password',
  RATE_LIMITED: 'Too many sign-in attempts. Please try again later.',
  UNAVAILABLE: 'Sign-in is temporarily unavailable. Please try again later.',
} as const;

export const PUBLIC_ADMIN_LOGIN_MESSAGES: Readonly<
  Partial<Record<number, readonly string[]>>
> = {
  [HTTP_STATUS.BAD_REQUEST]: [
    'Please enter a valid email address',
    'Password is required',
    'Password must not exceed 20 characters',
  ],
  [HTTP_STATUS.UNAUTHORIZED]: [ADMIN_LOGIN_MESSAGES.INVALID_CREDENTIALS],
  [HTTP_STATUS.TOO_MANY_REQUESTS]: ['Too many requests. Please try again later.'],
};
