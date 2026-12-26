import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LoginPage, setAccessToken } from '../../../../src/features/auth';
import { authService } from '../../../../src/features/auth/services/auth.service';
import { verifyOtpThunk } from '../../../../src/features/auth/store/authThunk';
import { ProtectedRoute } from '../../../../src/router/AuthGuards';
import { ROUTES } from '../../../../src/router/routes';
import { API_ERROR_KINDS } from '../../../../src/services/api/constants/axios.constants';
import type { NormalizedApiError } from '../../../../src/services/api/types/axios.types';
import { createTestStore, render, screen, userEvent, waitFor } from '../../../test-utils';

describe('AuthGuards and LoginPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('denies protected route access to an ACTIVE user without an access token', async () => {
    const testStore = createTestStore();

    // Simulate OTP verification fulfilling with ACTIVE status but no accessToken
    testStore.dispatch(
      verifyOtpThunk.fulfilled(
        {
          user: {
            id: 'user-1',
            name: 'Acme Corp',
            email: 'hr@acme.com',
            role: 'RECRUITER',
            status: 'ACTIVE',
          },
        },
        'req-1',
        { email: 'hr@acme.com', otp: '123456' },
      ),
    );

    const memoryRouter = createMemoryRouter(
      [
        {
          path: ROUTES.HOME,
          element: (
            <ProtectedRoute>
              <div>Protected Home</div>
            </ProtectedRoute>
          ),
        },
        { path: ROUTES.LOGIN, element: <div>Login Page</div> },
      ],
      { initialEntries: [ROUTES.HOME] },
    );

    render(
      <Provider store={testStore}>
        <RouterProvider router={memoryRouter} />
      </Provider>,
    );

    expect(await screen.findByText('Login Page')).toBeInTheDocument();
    expect(screen.queryByText('Protected Home')).not.toBeInTheDocument();
  });

  it('allows protected route access when user is authenticated with an access token', async () => {
    const testStore = createTestStore();
    testStore.dispatch(setAccessToken('valid-access-token'));

    const memoryRouter = createMemoryRouter(
      [
        {
          path: ROUTES.HOME,
          element: (
            <ProtectedRoute>
              <div>Protected Home</div>
            </ProtectedRoute>
          ),
        },
        { path: ROUTES.LOGIN, element: <div>Login Page</div> },
      ],
      { initialEntries: [ROUTES.HOME] },
    );

    render(
      <Provider store={testStore}>
        <RouterProvider router={memoryRouter} />
      </Provider>,
    );

    expect(await screen.findByText('Protected Home')).toBeInTheDocument();
    expect(screen.queryByText('Login Page')).not.toBeInTheDocument();
  });

  it('remains on the login page and displays the API error when login fails', async () => {
    const user = userEvent.setup();
    const loginError: NormalizedApiError = {
      kind: API_ERROR_KINDS.HTTP,
      message: 'Invalid email or password',
      status: 401,
      data: {
        success: false,
        message: 'Invalid email or password',
        error: { code: 'UNAUTHORIZED' },
      },
      isCancelled: false,
      originalError: new Error('Unauthorized'),
    };

    const loginSpy = vi
      .spyOn(authService, 'login')
      .mockRejectedValueOnce(loginError);

    const testStore = createTestStore();
    const memoryRouter = createMemoryRouter(
      [
        { path: ROUTES.LOGIN, element: <LoginPage /> },
        { path: ROUTES.HOME, element: <div>Protected Home</div> },
      ],
      { initialEntries: [ROUTES.LOGIN] },
    );

    render(
      <Provider store={testStore}>
        <RouterProvider router={memoryRouter} />
      </Provider>,
    );

    await user.type(screen.getByLabelText('Email'), 'hr@acme.com');
    await user.type(screen.getByLabelText('Password'), 'WrongPass123!');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(loginSpy).toHaveBeenCalledWith({
        email: 'hr@acme.com',
        password: 'WrongPass123!',
      });
    });

    expect(
      await screen.findByText('Invalid email or password'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Protected Home')).not.toBeInTheDocument();
    expect(memoryRouter.state.location.pathname).toBe(ROUTES.LOGIN);
  });
});
