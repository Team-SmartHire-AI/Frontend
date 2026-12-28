import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AdminProfilePage,
  adminProfileService,
} from '../../../../src/features/admin';
import { logout, setAccessToken } from '../../../../src/features/auth';
import { adminSignedIn } from '../../../../src/features/auth/store/authSlice';
import { loginThunk } from '../../../../src/features/auth/store/authThunk';
import { AdminLayout } from '../../../../src/layouts';
import { AdminRouteGuard } from '../../../../src/router/AdminRouteGuard';
import { ROUTES } from '../../../../src/router/routes';
import { API_ERROR_KINDS } from '../../../../src/services/api/constants/axios.constants';
import type { NormalizedApiError } from '../../../../src/services/api/types/axios.types';
import {
  createTestStore,
  render,
  screen,
  userEvent,
  waitFor,
} from '../../../test-utils';

function seedAuthenticatedUser(
  store: ReturnType<typeof createTestStore>,
  role: 'ADMIN' | 'CANDIDATE',
) {
  store.dispatch(
    loginThunk.fulfilled(
      {
        accessToken: 'test-token',
        user: {
          id: 'user-1',
          name: role === 'ADMIN' ? 'Super Admin' : 'Candidate User',
          email: role === 'ADMIN' ? 'admin@smarthire.ai' : 'cand@example.com',
          role,
          status: 'ACTIVE',
        },
      },
      'req-1',
      { email: 'admin@smarthire.ai', password: 'Password@123' },
    ),
  );
  store.dispatch(setAccessToken('test-token'));
}

function renderAdminProfileRoute(store: ReturnType<typeof createTestStore>) {
  const memoryRouter = createMemoryRouter(
    [
      { path: ROUTES.ADMIN_LOGIN, element: <div>Admin Login Page</div> },
      { path: ROUTES.HOME, element: <div>User Home Page</div> },
      { path: ROUTES.FORGOT_PASSWORD, element: <div>Forgot Password Page</div> },
      {
        element: <AdminRouteGuard />,
        children: [
          {
            element: <AdminLayout />,
            children: [
              { path: ROUTES.ADMIN_PROFILE, element: <AdminProfilePage /> },
            ],
          },
        ],
      },
    ],
    { initialEntries: [ROUTES.ADMIN_PROFILE] },
  );

  render(
    <Provider store={store}>
      <RouterProvider router={memoryRouter} />
    </Provider>,
  );

  return { memoryRouter };
}

describe('AdminRouteGuard and AdminProfilePage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('redirects unauthenticated users to /admin/login and non-admins to /', async () => {
    const unauthStore = createTestStore();
    renderAdminProfileRoute(unauthStore);
    expect(await screen.findByText('Admin Login Page')).toBeInTheDocument();

    const candStore = createTestStore();
    seedAuthenticatedUser(candStore, 'CANDIDATE');
    renderAdminProfileRoute(candStore);
    expect(await screen.findByText('User Home Page')).toBeInTheDocument();
  });

  it('loads admin profile inside AdminLayout, updates name, and navigates to forgot password on reset', async () => {
    const user = userEvent.setup();
    const store = createTestStore();
    seedAuthenticatedUser(store, 'ADMIN');

    vi.spyOn(adminProfileService, 'getProfile').mockResolvedValueOnce({
      success: true,
      message: 'Retrieved',
      data: {
        profile: {
          id: 'user-1',
          name: 'Super Admin',
          email: 'admin@smarthire.ai',
          role: 'ADMIN',
          status: 'ACTIVE',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-02T00:00:00.000Z',
        },
      },
    });

    const updateSpy = vi
      .spyOn(adminProfileService, 'updateProfile')
      .mockResolvedValueOnce({
        success: true,
        message: 'Updated',
        data: {
          profile: {
            id: 'user-1',
            name: 'Updated Admin',
            email: 'admin@smarthire.ai',
            role: 'ADMIN',
            status: 'ACTIVE',
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-03T00:00:00.000Z',
          },
        },
      });

    renderAdminProfileRoute(store);

    expect(
      await screen.findByRole('heading', { name: 'Admin Profile' }),
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue('admin@smarthire.ai')).toBeDisabled();

    const nameInput = screen.getByLabelText('Full name');
    await user.clear(nameInput);
    await user.type(nameInput, '  Updated Admin  ');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith({ name: 'Updated Admin' });
    });
    expect(
      await screen.findByText('Profile updated successfully.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reset password' }));
    expect(
      await screen.findByText('Forgot Password Page'),
    ).toBeInTheDocument();
  });

  it('displays API error when profile update fails', async () => {
    const user = userEvent.setup();
    const store = createTestStore();
    seedAuthenticatedUser(store, 'ADMIN');

    vi.spyOn(adminProfileService, 'getProfile').mockResolvedValueOnce({
      success: true,
      message: 'Retrieved',
      data: {
        profile: {
          id: 'user-1',
          name: 'Super Admin',
          email: 'admin@smarthire.ai',
          role: 'ADMIN',
          status: 'ACTIVE',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-02T00:00:00.000Z',
        },
      },
    });

    const apiError: NormalizedApiError = {
      kind: API_ERROR_KINDS.HTTP,
      message: 'Admin name must be at least 2 characters',
      status: 400,
      isCancelled: false,
      originalError: new Error('Bad Request'),
    };
    vi.spyOn(adminProfileService, 'updateProfile').mockRejectedValueOnce(
      apiError,
    );

    renderAdminProfileRoute(store);

    await screen.findByRole('heading', { name: 'Admin Profile' });
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(
      await screen.findByText('Admin name must be at least 2 characters'),
    ).toBeInTheDocument();
  });

  it('redirects to /admin/login and clears profile when server denies access (403)', async () => {
    const store = createTestStore();
    seedAuthenticatedUser(store, 'ADMIN');

    const deniedError: NormalizedApiError = {
      kind: API_ERROR_KINDS.HTTP,
      message: 'Active administrator access required',
      status: 403,
      isCancelled: false,
      originalError: new Error('Forbidden'),
    };
    vi.spyOn(adminProfileService, 'getProfile').mockRejectedValueOnce(
      deniedError,
    );

    renderAdminProfileRoute(store);

    expect(await screen.findByText('Admin Login Page')).toBeInTheDocument();
    expect(store.getState().auth.isAuthenticated).toBe(false);
    expect(store.getState().adminProfile.profile).toBeNull();
    expect(store.getState().adminProfile.verified).toBe(false);
  });

  it('keeps session and shows retry UI without exposing profile on temporary network outage', async () => {
    const user = userEvent.setup();
    const store = createTestStore();
    seedAuthenticatedUser(store, 'ADMIN');

    const networkError: NormalizedApiError = {
      kind: API_ERROR_KINDS.NETWORK,
      message: 'Network error',
      isCancelled: false,
      originalError: new Error('Network'),
    };
    const getSpy = vi
      .spyOn(adminProfileService, 'getProfile')
      .mockRejectedValueOnce(networkError)
      .mockResolvedValueOnce({
        success: true,
        message: 'Retrieved',
        data: {
          profile: {
            id: 'user-1',
            name: 'Super Admin',
            email: 'admin@smarthire.ai',
            role: 'ADMIN',
            status: 'ACTIVE',
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-02T00:00:00.000Z',
          },
        },
      });

    renderAdminProfileRoute(store);

    expect(await screen.findByRole('alert')).toHaveTextContent('Network error');
    expect(
      screen.queryByRole('heading', { name: 'Admin Profile' }),
    ).not.toBeInTheDocument();
    expect(store.getState().auth.isAuthenticated).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(
      await screen.findByRole('heading', { name: 'Admin Profile' }),
    ).toBeInTheDocument();
    expect(getSpy).toHaveBeenCalledTimes(2);
  });

  it('clears admin profile centrally on logout or account switch', async () => {
    const store = createTestStore();
    seedAuthenticatedUser(store, 'ADMIN');

    vi.spyOn(adminProfileService, 'getProfile').mockResolvedValueOnce({
      success: true,
      message: 'Retrieved',
      data: {
        profile: {
          id: 'user-1',
          name: 'Admin One',
          email: 'admin1@smarthire.ai',
          role: 'ADMIN',
          status: 'ACTIVE',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-02T00:00:00.000Z',
        },
      },
    });

    renderAdminProfileRoute(store);
    await screen.findByRole('heading', { name: 'Admin Profile' });
    expect(store.getState().adminProfile.profile?.name).toBe('Admin One');

    store.dispatch(logout());
    expect(store.getState().adminProfile.profile).toBeNull();
    expect(store.getState().adminProfile.verified).toBe(false);

    store.dispatch(
      adminSignedIn({
        accessToken: 'other-admin-token',
        user: {
          id: 'admin-2',
          name: 'Admin Two',
          email: 'admin2@smarthire.ai',
          role: 'ADMIN',
          status: 'ACTIVE',
        },
      }),
    );
    expect(store.getState().adminProfile.profile).toBeNull();
  });
});
