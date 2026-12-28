import { configureStore } from '@reduxjs/toolkit';
import { act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CandidateRegister,
  ForgotPasswordPage,
  ResetPasswordPage,
  VerifyOtpPage,
} from '../../../../src/features/auth';
import { authService } from '../../../../src/features/auth/services/auth.service';
import {
  ProtectedRoute,
  ResetPasswordRoute,
} from '../../../../src/router/AuthGuards';
import { ROUTES } from '../../../../src/router/routes';
import { rootReducer } from '../../../../src/store/rootReducer';
import {
  render,
  renderWithProviders,
  screen,
  userEvent,
  waitFor,
} from '../../../test-utils';

describe('Register, Verify OTP, Forgot Password & Reset Password Flows', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('redirects direct /verify-otp visits without email back to /register', () => {
    const store = configureStore({ reducer: rootReducer });
    const memoryRouter = createMemoryRouter(
      [
        { path: ROUTES.VERIFY_OTP, element: <VerifyOtpPage /> },
        { path: ROUTES.REGISTER, element: <div>Register Page</div> },
      ],
      { initialEntries: [ROUTES.VERIFY_OTP] },
    );

    render(
      <Provider store={store}>
        <RouterProvider router={memoryRouter} />
      </Provider>,
    );

    expect(screen.getByText('Register Page')).toBeInTheDocument();
    expect(memoryRouter.state.location.pathname).toBe(ROUTES.REGISTER);
  });

  it('completes Register -> Verify OTP -> Home workflow as authenticated user', async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, 'register').mockResolvedValueOnce({
      success: true,
      message: 'Account created successfully',
      data: {
        user: {
          id: 'user-1',
          name: 'Jane Doe',
          email: 'jane@example.com',
          status: 'UNVERIFIED',
        },
      },
    });
    const verifySpy = vi.spyOn(authService, 'verifyOtp').mockResolvedValueOnce({
      success: true,
      message: 'OTP verified successfully',
      data: {
        user: {
          id: 'user-1',
          name: 'Jane Doe',
          email: 'jane@example.com',
          status: 'ACTIVE',
        },
        accessToken: 'jwt-verified-access-token',
      },
    });

    const store = configureStore({ reducer: rootReducer });
    const memoryRouter = createMemoryRouter(
      [
        { path: ROUTES.REGISTER, element: <CandidateRegister /> },
        { path: ROUTES.VERIFY_OTP, element: <VerifyOtpPage /> },
        {
          path: ROUTES.HOME,
          element: (
            <ProtectedRoute>
              <div>Home Page</div>
            </ProtectedRoute>
          ),
        },
      ],
      { initialEntries: [ROUTES.REGISTER] },
    );

    render(
      <Provider store={store}>
        <RouterProvider router={memoryRouter} />
      </Provider>,
    );

    await user.type(screen.getByLabelText('Full name'), 'Jane Doe');
    await user.type(screen.getByLabelText('Email address'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), 'Password1');
    await user.type(screen.getByLabelText('Confirm password'), 'Password1');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByRole('heading', { name: 'Verify your email' }),
    ).toBeInTheDocument();
    expect(memoryRouter.state.location.pathname).toBe(ROUTES.VERIFY_OTP);

    for (let index = 0; index < 6; index += 1) {
      await user.type(
        screen.getByLabelText(`Verification code digit ${index + 1}`),
        String(index + 1),
      );
    }
    await user.click(screen.getByRole('button', { name: 'Verify email' }));

    await waitFor(() => {
      expect(verifySpy).toHaveBeenCalledWith({
        email: 'jane@example.com',
        otp: '123456',
        purpose: 'EMAIL_VERIFICATION',
      });
    });

    expect(await screen.findByText('Home Page')).toBeInTheDocument();
    expect(memoryRouter.state.location.pathname).toBe(ROUTES.HOME);
    expect(store.getState().auth.isAuthenticated).toBe(true);
    expect(store.getState().auth.accessToken).toBe('jwt-verified-access-token');
  }, 15_000);

  it('allows resending OTP after 30s countdown and displays confirmation', async () => {
    vi.useFakeTimers();
    const resendSpy = vi.spyOn(authService, 'resendOtp').mockResolvedValueOnce({
      success: true,
      message: 'A new verification code has been sent',
      data: null,
    });

    const store = configureStore({ reducer: rootReducer });
    const memoryRouter = createMemoryRouter(
      [{ path: ROUTES.VERIFY_OTP, element: <VerifyOtpPage /> }],
      {
        initialEntries: [
          {
            pathname: ROUTES.VERIFY_OTP,
            state: { email: 'jane@example.com', purpose: 'PASSWORD_RESET' },
          },
        ],
      },
    );

    render(
      <Provider store={store}>
        <RouterProvider router={memoryRouter} />
      </Provider>,
    );

    for (let second = 0; second < 30; second += 1) {
      await act(async () => {
        vi.advanceTimersByTime(1000);
      });
    }

    vi.useRealTimers();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Resend code' }));

    await waitFor(() => {
      expect(resendSpy).toHaveBeenCalledWith({
        email: 'jane@example.com',
        purpose: 'PASSWORD_RESET',
      });
    });

    expect(
      await screen.findByText('A new verification code has been sent'),
    ).toBeInTheDocument();
  });

  it('redirects direct /reset-password visits without completed OTP verification back to /forgot-password', () => {
    const store = configureStore({ reducer: rootReducer });
    const memoryRouter = createMemoryRouter(
      [
        {
          path: ROUTES.RESET_PASSWORD,
          element: (
            <ResetPasswordRoute>
              <ResetPasswordPage />
            </ResetPasswordRoute>
          ),
        },
        { path: ROUTES.FORGOT_PASSWORD, element: <div>Forgot Password Page</div> },
      ],
      { initialEntries: [`${ROUTES.RESET_PASSWORD}?token=unverified_fake_token`] },
    );

    render(
      <Provider store={store}>
        <RouterProvider router={memoryRouter} />
      </Provider>,
    );

    expect(screen.getByText('Forgot Password Page')).toBeInTheDocument();
    expect(memoryRouter.state.location.pathname).toBe(ROUTES.FORGOT_PASSWORD);
  });

  it('completes ForgotPassword -> Verify OTP -> ResetPassword -> Home workflow as authenticated user', async () => {
    const user = userEvent.setup();
    const forgotSpy = vi
      .spyOn(authService, 'forgotPassword')
      .mockResolvedValueOnce({
        success: true,
        message: 'Verification code sent for password reset',
        data: null,
      });
    const verifySpy = vi.spyOn(authService, 'verifyOtp').mockResolvedValueOnce({
      success: true,
      message: 'OTP verified successfully',
      data: {
        user: {
          id: 'user-1',
          name: 'Jane Doe',
          email: 'jane@example.com',
          status: 'ACTIVE',
        },
        resetToken: 'valid_reset_token_123456',
      },
    });
    const resetSpy = vi
      .spyOn(authService, 'resetPassword')
      .mockResolvedValueOnce({
        success: true,
        message: 'Password has been reset successfully',
        data: {
          user: {
            id: 'user-1',
            name: 'Jane Doe',
            email: 'jane@example.com',
            status: 'ACTIVE',
          },
          accessToken: 'jwt-reset-access-token',
        },
      });

    const store = configureStore({ reducer: rootReducer });
    const memoryRouter = createMemoryRouter(
      [
        {
          path: ROUTES.HOME,
          element: (
            <ProtectedRoute>
              <div>Home Page</div>
            </ProtectedRoute>
          ),
        },
        { path: ROUTES.FORGOT_PASSWORD, element: <ForgotPasswordPage /> },
        { path: ROUTES.VERIFY_OTP, element: <VerifyOtpPage /> },
        {
          path: ROUTES.RESET_PASSWORD,
          element: (
            <ResetPasswordRoute>
              <ResetPasswordPage />
            </ResetPasswordRoute>
          ),
        },
      ],
      { initialEntries: [ROUTES.FORGOT_PASSWORD] },
    );

    render(
      <Provider store={store}>
        <RouterProvider router={memoryRouter} />
      </Provider>,
    );

    await user.type(
      screen.getByLabelText('Email address'),
      ' JANE@Example.com ',
    );
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));

    await waitFor(() => {
      expect(forgotSpy).toHaveBeenCalledWith({ email: 'jane@example.com' });
    });

    expect(
      await screen.findByRole('heading', { name: 'Verify your email' }),
    ).toBeInTheDocument();
    expect(memoryRouter.state.location.pathname).toBe(ROUTES.VERIFY_OTP);

    for (let index = 0; index < 6; index += 1) {
      await user.type(
        screen.getByLabelText(`Verification code digit ${index + 1}`),
        String(index + 1),
      );
    }
    await user.click(screen.getByRole('button', { name: 'Verify email' }));

    await waitFor(() => {
      expect(verifySpy).toHaveBeenCalledWith({
        email: 'jane@example.com',
        otp: '123456',
        purpose: 'PASSWORD_RESET',
      });
    });

    expect(
      await screen.findByRole('heading', { name: 'Create new password' }),
    ).toBeInTheDocument();
    expect(memoryRouter.state.location.pathname).toBe(ROUTES.RESET_PASSWORD);
    expect(memoryRouter.state.location.search).toBe('');

    await user.type(screen.getByLabelText('New password'), 'NewPassword@1');
    await user.type(screen.getByLabelText('Confirm password'), 'NewPassword@1');
    await user.click(screen.getByRole('button', { name: 'Reset password' }));

    await waitFor(() => {
      expect(resetSpy).toHaveBeenCalledWith({
        token: 'valid_reset_token_123456',
        newPassword: 'NewPassword@1',
      });
    });

    expect(await screen.findByText('Home Page')).toBeInTheDocument();
    expect(memoryRouter.state.location.pathname).toBe(ROUTES.HOME);
    expect(store.getState().auth.isAuthenticated).toBe(true);
    expect(store.getState().auth.accessToken).toBe('jwt-reset-access-token');
    expect(store.getState().passwordRecovery.resetToken).toBeNull();
    expect(store.getState().passwordRecovery.email).toBeNull();
  }, 15_000);

  it('rejects new passwords missing a special character or exceeding 20 characters', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ResetPasswordPage />, {
      route: `${ROUTES.RESET_PASSWORD}?token=valid_reset_token_123456`,
    });

    const passwordInput = screen.getByLabelText('New password');
    await user.type(passwordInput, 'NewPassword1');
    await user.type(screen.getByLabelText('Confirm password'), 'NewPassword1');
    await user.click(screen.getByRole('button', { name: 'Reset password' }));

    expect(
      await screen.findByText(
        'Use 8 to 20 characters with at least 1 number and 1 special character',
      ),
    ).toBeInTheDocument();

    await user.clear(passwordInput);
    await user.type(passwordInput, 'TooLongPassword@12345');
    await user.click(screen.getByRole('button', { name: 'Reset password' }));

    expect(
      await screen.findByText(
        'Use 8 to 20 characters with at least 1 number and 1 special character',
      ),
    ).toBeInTheDocument();
  });

  it('shows error when reset-password route is missing a token', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ResetPasswordPage />, {
      route: ROUTES.RESET_PASSWORD,
    });

    await user.type(screen.getByLabelText('New password'), 'NewPassword@1');
    await user.type(screen.getByLabelText('Confirm password'), 'NewPassword@1');
    await user.click(screen.getByRole('button', { name: 'Reset password' }));

    expect(
      await screen.findByText(
        'Invalid or missing password reset token. Please request a new reset code.',
      ),
    ).toBeInTheDocument();
  });
});
