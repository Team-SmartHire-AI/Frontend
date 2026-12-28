import { expect, it } from 'vitest';
import { loginErrorMessage } from '../../../../src/features/auth/hooks/useAdminLogin';
import { API_ERROR_KINDS } from '../../../../src/services/api/constants/axios.constants';

it('preserves public feedback without revealing account status or server details', () => {
  const message = 'Please enter a valid email address';
  expect(loginErrorMessage({ status: 400, message })).toBe(message);
  expect(loginErrorMessage({ status: 401, message: 'Unknown account' })).toBe(
    loginErrorMessage({ status: 403, message: 'Suspended account' }),
  );
  expect(
    loginErrorMessage({ status: 500, message: 'database connection failed' }),
  ).not.toContain('database');
  expect(loginErrorMessage({ status: 429 })).toContain('Too many');
  expect(loginErrorMessage({ kind: API_ERROR_KINDS.NETWORK })).toContain('internet');
  expect(loginErrorMessage({ kind: API_ERROR_KINDS.TIMEOUT })).toContain('timed out');
  expect(loginErrorMessage({ isCancelled: true })).toBe('');
});
