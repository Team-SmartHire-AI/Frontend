import { afterEach, expect, it, vi } from 'vitest';
import { consumeGoogleRedirect, startGoogleSignIn } from '../../../../src/features/auth/services/googleRedirect';
import { API_ENDPOINTS } from '../../../../src/services/api/endpoints';
import axiosInstance from '../../../../src/services/api/axios';

afterEach(() => {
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
