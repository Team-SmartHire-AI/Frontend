import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OtpVerificationPage } from '../../../../src/features/auth';
import { authService } from '../../../../src/features/auth/services/auth.service';
import { ROUTES } from '../../../../src/router/routes';
import { API_ERROR_KINDS } from '../../../../src/services/api/constants/axios.constants';
import type { NormalizedApiError } from '../../../../src/services/api/types/axios.types';
import {
  act,
  createTestStore,
  fireEvent,
  render,
  screen,
  userEvent,
  waitFor,
} from '../../../test-utils';

function renderOtpRoute(email = 'hr@acme.com') {
  const testStore = createTestStore();
  const memoryRouter = createMemoryRouter(
    [
      { path: ROUTES.VERIFY_EMAIL, element: <OtpVerificationPage /> },
      { path: ROUTES.HOME, element: <div>Home Page</div> },
    ],
    {
      initialEntries: [{ pathname: ROUTES.VERIFY_EMAIL, state: { email } }],
    },
  );

  render(
    <Provider store={testStore}>
      <RouterProvider router={memoryRouter} />
    </Provider>,
  );

  return { testStore, memoryRouter };
}

async function enterOtpDigits(
  user: ReturnType<typeof userEvent.setup>,
  code: string,
) {
  for (let i = 0; i < code.length; i += 1) {
    await user.type(
      screen.getByLabelText(`Verification digit ${i + 1}`),
      code[i],
    );
  }
}

describe('OtpVerificationPage', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('navigates to the home page when OTP verification succeeds', async () => {
    const user = userEvent.setup();
    const verifySpy = vi.spyOn(authService, 'verifyOtp').mockResolvedValueOnce({
      success: true,
      message: 'Email verified',
      data: {
        user: {
          id: 'rec-1',
          name: 'Acme Corp',
          email: 'hr@acme.com',
          role: 'RECRUITER',
          status: 'ACTIVE',
        },
        accessToken: 'verified-access-token',
      },
    });

    const { testStore } = renderOtpRoute('hr@acme.com');

    await enterOtpDigits(user, '123456');
    await user.click(screen.getByRole('button', { name: 'Verify email' }));

    await waitFor(() => {
      expect(verifySpy).toHaveBeenCalledWith({
        email: 'hr@acme.com',
        otp: '123456',
      });
    });

    expect(await screen.findByText('Home Page')).toBeInTheDocument();
    expect(testStore.getState().auth.isAuthenticated).toBe(true);
    expect(testStore.getState().auth.accessToken).toBe('verified-access-token');
  });

  it('displays an error when an invalid OTP is submitted', async () => {
    const user = userEvent.setup();
    const apiError: NormalizedApiError = {
      kind: API_ERROR_KINDS.HTTP,
      message: 'Invalid or expired verification code',
      status: 400,
      data: {
        success: false,
        message: 'Invalid or expired verification code',
        error: { code: 'BAD_REQUEST' },
      },
      isCancelled: false,
      originalError: new Error('Invalid OTP'),
    };

    vi.spyOn(authService, 'verifyOtp').mockRejectedValueOnce(apiError);

    renderOtpRoute('hr@acme.com');

    await enterOtpDigits(user, '999999');
    await user.click(screen.getByRole('button', { name: 'Verify email' }));

    expect(
      await screen.findByText('Invalid or expired verification code'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Home Page')).not.toBeInTheDocument();
  });

  it('displays an error on resend OTP failure and allows retrying after cooldown', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    const advanceSeconds = async (seconds: number) => {
      for (let i = 0; i < seconds; i += 1) {
        await act(async () => {
          vi.advanceTimersByTime(1000);
        });
      }
    };

    const resendError: NormalizedApiError = {
      kind: API_ERROR_KINDS.HTTP,
      message: 'Please wait before requesting another code',
      status: 429,
      data: {
        success: false,
        message: 'Please wait before requesting another code',
        error: { code: 'TOO_MANY_REQUESTS' },
      },
      isCancelled: false,
      originalError: new Error('Too Many Requests'),
    };

    const resendSpy = vi
      .spyOn(authService, 'resendOtp')
      .mockRejectedValueOnce(resendError)
      .mockResolvedValueOnce({
        success: true,
        message: 'Code resent',
        data: null,
      });

    renderOtpRoute('hr@acme.com');

    await advanceSeconds(30);

    fireEvent.click(screen.getByRole('button', { name: 'Resend code' }));

    expect(
      await screen.findByText('Please wait before requesting another code'),
    ).toBeInTheDocument();
    expect(resendSpy).toHaveBeenCalledTimes(1);

    // Cooldown restarts; advance 30s again and retry
    expect(screen.getByText(/Resend code in 00:30/)).toBeInTheDocument();
    await advanceSeconds(30);

    fireEvent.click(screen.getByRole('button', { name: 'Resend code' }));

    await waitFor(() => {
      expect(resendSpy).toHaveBeenCalledTimes(2);
    });
    expect(
      screen.queryByText('Please wait before requesting another code'),
    ).not.toBeInTheDocument();
  });
});
