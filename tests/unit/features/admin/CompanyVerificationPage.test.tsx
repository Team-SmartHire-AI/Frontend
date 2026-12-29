import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AdminProfilePage,
  adminProfileService,
  CompanyVerificationPage,
} from '../../../../src/features/admin';
import { setAccessToken } from '../../../../src/features/auth';
import { loginThunk } from '../../../../src/features/auth/store/authThunk';
import { AdminLayout } from '../../../../src/layouts';
import { AdminRouteGuard } from '../../../../src/router/AdminRouteGuard';
import { ROUTES } from '../../../../src/router/routes';
import {
  createTestStore,
  render,
  screen,
  userEvent,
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

function renderAdminCompaniesRoute(store: ReturnType<typeof createTestStore>) {
  const memoryRouter = createMemoryRouter(
    [
      { path: ROUTES.ADMIN_LOGIN, element: <div>Admin Login Page</div> },
      { path: ROUTES.HOME, element: <div>User Home Page</div> },
      {
        element: <AdminRouteGuard />,
        children: [
          {
            element: <AdminLayout />,
            children: [
              { path: ROUTES.ADMIN_PROFILE, element: <AdminProfilePage /> },
              {
                path: ROUTES.ADMIN_COMPANIES,
                element: <CompanyVerificationPage />,
              },
            ],
          },
        ],
      },
    ],
    { initialEntries: [ROUTES.ADMIN_COMPANIES] },
  );

  render(
    <Provider store={store}>
      <RouterProvider router={memoryRouter} />
    </Provider>,
  );

  return { memoryRouter };
}

describe('CompanyVerificationPage (/admin/company)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('redirects unauthenticated or non-admin users away from /admin/company', async () => {
    const guestStore = createTestStore();
    renderAdminCompaniesRoute(guestStore);
    expect(await screen.findByText('Admin Login Page')).toBeInTheDocument();

    const candidateStore = createTestStore();
    seedAuthenticatedUser(candidateStore, 'CANDIDATE');
    renderAdminCompaniesRoute(candidateStore);
    expect(await screen.findByText('User Home Page')).toBeInTheDocument();
  });

  it('renders company verification header, filters by tab and search, and handles row review', async () => {
    const user = userEvent.setup();
    const store = createTestStore();
    seedAuthenticatedUser(store, 'ADMIN');
    renderAdminCompaniesRoute(store);

    expect(
      await screen.findByRole('heading', { name: 'Company verification' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Orbit Systems')).toBeInTheDocument();
    expect(screen.queryByText('Nexa Labs')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Verified/i }));
    expect(screen.getByText('Nexa Labs')).toBeInTheDocument();
    expect(screen.queryByText('Orbit Systems')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /All companies/i }));
    const searchInput = screen.getByLabelText('Search platform');
    await user.type(searchInput, 'orbit');
    expect(screen.getByText('Orbit Systems')).toBeInTheDocument();
    expect(screen.queryByText('BrightStack')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Review/i }));
    const summary = screen.getByRole('region', {
      name: 'Selected company summary',
    });
    expect(summary).toHaveTextContent('orbit.com');

    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(
      screen.queryByRole('region', { name: 'Selected company summary' }),
    ).not.toBeInTheDocument();
  });

  it('resets the navbar header when navigating from /admin/company to /admin/profile', async () => {
    const user = userEvent.setup();
    const store = createTestStore();
    seedAuthenticatedUser(store, 'ADMIN');
    vi.spyOn(adminProfileService, 'getProfile').mockResolvedValue({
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

    renderAdminCompaniesRoute(store);
    expect(
      await screen.findByRole('heading', { name: 'Company verification' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Profile' }));

    expect(
      await screen.findByRole('heading', { name: 'Platform administration' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Company verification' }),
    ).not.toBeInTheDocument();
  });
});
