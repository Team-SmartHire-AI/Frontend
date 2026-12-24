import { describe, expect, it, vi } from 'vitest';
import { authService } from '../../../../src/features/auth/services/auth.service';
import {
  extractThunkError,
  extractThunkErrorMessage,
} from '../../../../src/features/auth/store/authThunk';
import axiosInstance from '../../../../src/services/api/axios';
import { API_ERROR_KINDS } from '../../../../src/services/api/constants/axios.constants';
import { API_ENDPOINTS } from '../../../../src/services/api/endpoints';
import type { NormalizedApiError } from '../../../../src/services/api/types/axios.types';

describe('API Gateway client & auth error handling', () => {
  it('configures axiosInstance with credentials enabled for HttpOnly refresh cookies', () => {
    expect(axiosInstance.defaults.withCredentials).toBe(true);
    expect(axiosInstance.defaults.timeout).toBe(10000);
  });

  it('calls the API Gateway Identity health endpoint via authService', async () => {
    const getSpy = vi.spyOn(axiosInstance, 'get').mockResolvedValueOnce({
      data: {
        success: true,
        message: 'Service is healthy',
        data: {
          service: 'identity-service',
          status: 'UP',
          timestamp: '2026-12-22T00:00:00.000Z',
          uptime: 12,
        },
      },
    });

    const result = await authService.checkIdentityHealth();

    expect(getSpy).toHaveBeenCalledWith(API_ENDPOINTS.HEALTH.IDENTITY);
    expect(result.success).toBe(true);
    expect(result.data.service).toBe('identity-service');
  });

  it('extracts server and network error messages from NormalizedApiError', () => {
    const httpErr: NormalizedApiError = {
      kind: API_ERROR_KINDS.HTTP,
      message: 'Account already exists',
      status: 409,
      isCancelled: false,
      originalError: new Error('conflict'),
    };
    const networkErr: NormalizedApiError = {
      kind: API_ERROR_KINDS.NETWORK,
      message: 'Unable to reach the server. Please try again later.',
      isCancelled: false,
      originalError: new Error('ECONNREFUSED'),
    };

    expect(extractThunkErrorMessage(httpErr, 'Fallback')).toBe(
      'Account already exists',
    );
    expect(extractThunkErrorMessage(networkErr, 'Fallback')).toBe(
      'Unable to reach the server. Please try again later.',
    );
    expect(extractThunkErrorMessage('unexpected', 'Fallback')).toBe('Fallback');
  });

  it('extracts field-level validation details matching backend error.details contract', () => {
    const validationErr: NormalizedApiError = {
      kind: API_ERROR_KINDS.HTTP,
      message: 'Validation failed',
      status: 400,
      data: {
        success: false,
        message: 'Validation failed',
        error: {
          code: 'VALIDATION_ERROR',
          details: [
            {
              location: 'body',
              path: 'email',
              message: 'Please enter a valid email address',
            },
            {
              location: 'body',
              path: 'password',
              message: 'Use at least 8 characters with a letter and a number',
            },
          ],
        },
      },
      isCancelled: false,
      originalError: new Error('Bad Request'),
    };

    const parsed = extractThunkError(validationErr, 'Fallback');
    expect(parsed.fieldErrors).toEqual({
      email: 'Please enter a valid email address',
      password: 'Use at least 8 characters with a letter and a number',
    });
    expect(parsed.message).toContain('Please enter a valid email address');
  });
});
