import { configureStore } from '@reduxjs/toolkit';
import { act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ForgotPasswordPage,
  LoginPage,
  ResetPasswordPage,
  VerifyOtpPage,
} from '../../../../src/features/auth';
import { authService } from '../../../../src/features/auth/services/auth.service';
import { ROUTES } from '../../../../src/router/routes';
import { rootReducer } from '../../../../src/store/rootReducer';
import {
  render,
  renderWithProviders,
  screen,
  userEvent,
  waitFor,
} from '../../../test-utils';

describe('Verify OTP & Forgot Password Flows', () => {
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

  it('verifies 6-digit OTP via authService and navigates to /login with verified alert', async () => {
    const user = userEvent.setup();
    const verifySpy = vi.spyOn(authService, 'verifyOtp').mockResolvedValueOnce({
      success: true,
      message: 'Email verified successfully',
      data: {
        user: {
          id: 'user-1',
          name: 'Jane Doe',
          email: 'jane@example.com',
          status: 'ACTIVE',
        },
      },
    });

    const store = configureStore({ reducer: rootReducer });
    const memoryRouter = createMemoryRouter(
      [
        { path: ROUTES.VERIFY_OTP, element: <VerifyOtpPage /> },
        { path: ROUTES.LOGIN, element: <LoginPage /> },
      ],
      {
        initialEntries: [
          { pathname: ROUTES.VERIFY_OTP, state: { email: 'jane@example.com' } },
        ],
      },
    );

    render(
      <Provider store={store}>
        <RouterProvider router={memoryRouter} />
      </Provider>,
    );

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
      });
    });

    expect(
      await screen.findByText('Your email has been verified. Sign in to continue.'),
    ).toBeInTheDocument();
    expect(memoryRouter.state.location.pathname).toBe(ROUTES.LOGIN);
  });

  it('allows resending OTP after 30s countdown and displays confirmation', async () => {
    vi.useFakeTimers();
    const resendSpy = vi.spyOn(authService, 'resendOtp').mockResolvedValueOnce({
      success: true,
      message: 'If an unverified account exists, a verification code has been sent',
      data: null,
    });

    const store = configureStore({ reducer: rootReducer });
    const memoryRouter = createMemoryRouter(
      [{ path: ROUTES.VERIFY_OTP, element: <VerifyOtpPage /> }],
      {
        initialEntries: [
          { pathname: ROUTES.VERIFY_OTP, state: { email: 'jane@example.com' } },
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

    const resendButton = screen.getByRole('button', { name: 'Resend code' });
    await user.click(resendButton);

    await waitFor(() => {
      expect(resendSpy).toHaveBeenCalledWith({ email: 'jane@example.com' });
    });

    expect(
      await screen.findByText(
        'If an unverified account exists, a verification code has been sent',
      ),
    ).toBeInTheDocument();
  });

  it('links LoginPage Forgot password? to /forgot-password', () => {
    renderWithProviders(<LoginPage />, { route: ROUTES.LOGIN });
    expect(screen.getByRole('link', { name: 'Forgot password?' })).toHaveAttribute(
      'href',
      ROUTES.FORGOT_PASSWORD,
    );
  });

  it('submits forgot-password request through authService and renders confirmation', async () => {
    const user = userEvent.setup();
    const forgotSpy = vi
      .spyOn(authService, 'forgotPassword')
      .mockResolvedValueOnce({
        success: true,
        message:
          'If an account with that email exists, password reset instructions have been sent',
        data: null,
      });

    renderWithProviders(<ForgotPasswordPage />, {
      route: ROUTES.FORGOT_PASSWORD,
    });

    await user.type(screen.getByLabelText('Email address'), ' JANE@Example.com ');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));

    await waitFor(() => {
      expect(forgotSpy).toHaveBeenCalledWith({ email: 'jane@example.com' });
    });

    expect(
      await screen.findByText(
        'If an account with that email exists, password reset instructions have been sent',
      ),
    ).toBeInTheDocument();
  });

  it('submits reset-password with URL token through authService and navigates to /login', async () => {
    const user = userEvent.setup();
    const resetSpy = vi
      .spyOn(authService, 'resetPassword')
      .mockResolvedValueOnce({
        success: true,
        message: 'Password has been reset successfully',
        data: null,
      });

    const store = configureStore({ reducer: rootReducer });
    const memoryRouter = createMemoryRouter(
      [
        { path: ROUTES.RESET_PASSWORD, element: <ResetPasswordPage /> },
        { path: ROUTES.LOGIN, element: <LoginPage /> },
      ],
      {
        initialEntries: [`${ROUTES.RESET_PASSWORD}?token=valid_reset_token_123456`],
      },
    );

    render(
      <Provider store={store}>
        <RouterProvider router={memoryRouter} />
      </Provider>,
    );

    await user.type(screen.getByLabelText('New password'), 'NewPassword1');
    await user.type(screen.getByLabelText('Confirm password'), 'NewPassword1');
    await user.click(screen.getByRole('button', { name: 'Reset password' }));

    await waitFor(() => {
      expect(resetSpy).toHaveBeenCalledWith({
        token: 'valid_reset_token_123456',
        newPassword: 'NewPassword1',
      });
    });

    expect(
      await screen.findByText(
        'Your password has been reset. Sign in with your new password.',
      ),
    ).toBeInTheDocument();
    expect(memoryRouter.state.location.pathname).toBe(ROUTES.LOGIN);
  });

  it('shows error when reset-password route is missing a token', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ResetPasswordPage />, {
      route: ROUTES.RESET_PASSWORD,
    });

    await user.type(screen.getByLabelText('New password'), 'NewPassword1');
    await user.type(screen.getByLabelText('Confirm password'), 'NewPassword1');
    await user.click(screen.getByRole('button', { name: 'Reset password' }));

    expect(
      await screen.findByText(
        'Invalid or missing password reset token. Please request a new reset link.',
      ),
    ).toBeInTheDocument();
  });
});
