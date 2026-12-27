import { afterEach, expect, it, vi } from 'vitest';
import { consumeGoogleRedirect, startGoogleSignIn } from '../../../../src/features/auth/services/googleRedirect';
import { API_ENDPOINTS } from '../../../../src/services/api/endpoints';
import axiosInstance from '../../../../src/services/api/axios';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

it('navigates to Identity and consumes the Google return hint only once', () => {
  const assign = vi.fn();
  vi.stubGlobal('window', { location: { assign } });
  expect(consumeGoogleRedirect()).toBe(false);
  startGoogleSignIn();
  expect(assign).toHaveBeenCalledWith(axiosInstance.getUri({ url: API_ENDPOINTS.AUTH.GOOGLE }));
  expect(consumeGoogleRedirect()).toBe(true);
  expect(consumeGoogleRedirect()).toBe(false);
});

it.each([
  [599_999, true],
  [600_000, false],
  [600_001, false],
  [-1, false],
] as const)('checks the Google redirect age at %i ms and clears the hint', (elapsed, valid) => {
  vi.useFakeTimers();
  const start = Date.now();
  vi.setSystemTime(start);
  vi.stubGlobal('window', { location: { assign: vi.fn() } });
  startGoogleSignIn();
  vi.setSystemTime(start + elapsed);
  expect(consumeGoogleRedirect()).toBe(valid);
  vi.setSystemTime(start);
  expect(consumeGoogleRedirect()).toBe(false);
});

it.each(['1', 'invalid'])('discards an obsolete or malformed marker (%s)', (value) => {
  const key = 'smarthire.google.pending';
  sessionStorage.setItem(key, value);
  expect(consumeGoogleRedirect()).toBe(false);
  expect(sessionStorage.getItem(key)).toBeNull();
});
