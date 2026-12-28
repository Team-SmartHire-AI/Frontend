import * as googleRedirect from '../../../../src/features/auth/services/googleRedirect';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CandidateRegister,
  LoginPage,
  refreshSessionThunk,
  setAccessToken,
} from '../../../../src/features/auth';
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

  it('displays OAuth failure alert from query params on LoginPage and clears it on dismiss', async () => {
    const user = userEvent.setup();
    const testStore = createTestStore();
    const memoryRouter = createMemoryRouter(
      [{ path: ROUTES.LOGIN, element: <LoginPage /> }],
      { initialEntries: [`${ROUTES.LOGIN}?error=github_failed`] },
    );

    render(
      <Provider store={testStore}>
        <RouterProvider router={memoryRouter} />
      </Provider>,
    );

    expect(
      await screen.findByText(
        'GitHub sign-in failed. Please try again or use another sign-in method.',
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /dismiss/i }));
    expect(
      screen.queryByText(
        'GitHub sign-in failed. Please try again or use another sign-in method.',
      ),
    ).not.toBeInTheDocument();
  });

  it('renders Google and GitHub buttons on both LoginPage and CandidateRegister', async () => {
    const user = userEvent.setup();
    const start = vi.spyOn(googleRedirect, 'startGoogleSignIn').mockImplementation(() => {});
    const loginStore = createTestStore();
    const loginRouter = createMemoryRouter(
      [{ path: ROUTES.LOGIN, element: <LoginPage /> }],
      { initialEntries: [ROUTES.LOGIN] },
    );
    const { unmount } = render(
      <Provider store={loginStore}>
        <RouterProvider router={loginRouter} />
      </Provider>,
    );
    await user.click(screen.getByRole('button', { name: 'Google' }));
    expect(start).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'GitHub' })).toBeInTheDocument();
    unmount();

    const regStore = createTestStore();
    const regRouter = createMemoryRouter(
      [
        { path: ROUTES.REGISTER, element: <CandidateRegister /> },
        { path: ROUTES.LOGIN, element: <div>Login Page</div> },
        { path: ROUTES.RECRUITER_REGISTER, element: <div>Recruiter</div> },
      ],
      { initialEntries: [ROUTES.REGISTER] },
    );
    render(
      <Provider store={regStore}>
        <RouterProvider router={regRouter} />
      </Provider>,
    );
    await user.click(screen.getByRole('button', { name: 'Google' }));
    expect(start).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: 'GitHub' })).toBeInTheDocument();
  });

  it('hydrates auth session via refreshSessionThunk without setting error on failure', async () => {
    const testStore = createTestStore();
    vi.spyOn(authService, 'refresh').mockResolvedValueOnce({
      success: true,
      message: 'Refreshed',
      data: {
        accessToken: 'fresh-token',
        user: {
          id: 'gh-1',
          name: 'Octo Cat',
          email: 'octo@example.com',
          role: 'CANDIDATE',
          status: 'ACTIVE',
        },
      },
    });

    await testStore.dispatch(refreshSessionThunk());
    expect(testStore.getState().auth.isAuthenticated).toBe(true);
    expect(testStore.getState().auth.accessToken).toBe('fresh-token');
    expect(testStore.getState().auth.user?.email).toBe('octo@example.com');

    vi.spyOn(authService, 'refresh').mockRejectedValueOnce({status:503});
    await testStore.dispatch(refreshSessionThunk());
    expect(testStore.getState().auth.accessToken).toBe('fresh-token');
    vi.spyOn(authService, 'refresh').mockRejectedValueOnce({status:401});
    await testStore.dispatch(refreshSessionThunk());
    expect(testStore.getState().auth.isAuthenticated).toBe(false);
    expect(testStore.getState().auth.accessToken).toBeNull();
    expect(testStore.getState().auth.error).toBeNull();
  });
});
