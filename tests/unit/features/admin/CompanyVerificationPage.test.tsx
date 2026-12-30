import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  adminCompaniesService,
  AdminProfilePage,
  adminProfileService,
  CompanyDetailsPage,
  CompanyJobsPage,
  CompanyVerificationPage,
} from '../../../../src/features/admin';
import { setAccessToken } from '../../../../src/features/auth';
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

function renderAdminCompaniesRoute(
  store: ReturnType<typeof createTestStore>,
  initialEntry: string = ROUTES.ADMIN_COMPANIES,
) {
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
              {
                path: ROUTES.ADMIN_COMPANY_DETAILS,
                element: <CompanyDetailsPage />,
              },
              {
                path: ROUTES.ADMIN_COMPANY_JOBS,
                element: <CompanyJobsPage />,
              },
            ],
          },
        ],
      },
    ],
    { initialEntries: [initialEntry] },
  );

  render(
    <Provider store={store}>
      <RouterProvider router={memoryRouter} />
    </Provider>,
  );

  return { memoryRouter };
}

const SAMPLE_RESPONSE = {
  success: true,
  message: 'Companies retrieved successfully',
  data: {
    stats: {
      total: 3,
      verified: 1,
      pending: 1,
      rejected: 1,
      flagged: 0,
    },
    companies: [
      {
        id: 'comp-1',
        organizationId: 'org-1',
        name: 'Orbit Systems',
        email: 'hr@orbit.com',
        domain: 'orbit.com',
        website: 'https://orbit.com',
        description: 'Cloud infrastructure platform.',
        owner: {
          id: 'comp-1',
          name: 'Orbit Owner',
          email: 'owner@orbit.com',
        },
        accountStatus: 'UNVERIFIED',
        organizationStatus: 'PENDING',
        status: 'pending' as const,
        createdAt: '2026-02-01T10:00:00.000Z',
        updatedAt: '2026-02-01T10:00:00.000Z',
      },
      {
        id: 'comp-2',
        name: 'Nexa Labs',
        email: 'talent@nexalabs.com',
        domain: 'nexalabs.com',
        accountStatus: 'ACTIVE',
        status: 'verified' as const,
        createdAt: '2026-01-20T10:00:00.000Z',
        updatedAt: '2026-01-20T10:00:00.000Z',
      },
      {
        id: 'comp-3',
        name: 'Archived Org',
        email: 'ops@archived.io',
        domain: 'archived.io',
        accountStatus: 'SUSPENDED',
        status: 'rejected' as const,
        createdAt: '2026-01-10T10:00:00.000Z',
        updatedAt: '2026-01-10T10:00:00.000Z',
      },
    ],
  },
};

describe('CompanyVerificationPage and CompanyDetailsPage', () => {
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

  it('fetches database companies, filters by tab and search, and navigates to company details', async () => {
    const user = userEvent.setup();
    const store = createTestStore();
    seedAuthenticatedUser(store, 'ADMIN');
    vi.spyOn(adminCompaniesService, 'getCompanies').mockResolvedValue(
      SAMPLE_RESPONSE,
    );
    vi.spyOn(adminCompaniesService, 'getCompanyById').mockResolvedValue({
      success: true,
      message: 'Company retrieved successfully',
      data: { company: SAMPLE_RESPONSE.data.companies[0] },
    });

    const { memoryRouter } = renderAdminCompaniesRoute(store);

    expect(
      await screen.findByRole('heading', { name: 'Company verification' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Orbit Systems')).toBeInTheDocument();
    expect(screen.queryByText('Nexa Labs')).not.toBeInTheDocument();
    expect(
      screen.getByText('3 companies · 1 pending verification'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Verified/i }));
    expect(screen.getByText('Nexa Labs')).toBeInTheDocument();
    expect(screen.queryByText('Orbit Systems')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /All companies/i }));
    const searchInput = screen.getByLabelText('Search platform');
    await user.type(searchInput, 'orbit');
    expect(screen.getByText('Orbit Systems')).toBeInTheDocument();
    expect(screen.queryByText('Nexa Labs')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Review/i }));
    expect(memoryRouter.state.location.pathname).toBe(
      '/admin/companies/comp-1',
    );
    expect(
      await screen.findByRole('heading', { name: 'Company details' }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: 'Orbit Systems' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Cloud infrastructure platform.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Orbit Owner (owner@orbit.com)'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'orbit.com' })).toHaveAttribute(
      'href',
      'https://orbit.com',
    );
  });

  it('supports blocking/unblocking, viewing jobs route, and deleting a company', async () => {
    const user = userEvent.setup();
    const store = createTestStore();
    seedAuthenticatedUser(store, 'ADMIN');

    const activeOrbit = {
      ...SAMPLE_RESPONSE.data.companies[0],
      accountStatus: 'ACTIVE',
      status: 'verified' as const,
    };
    const blockedOrbit = {
      ...activeOrbit,
      accountStatus: 'SUSPENDED',
      status: 'rejected' as const,
    };

    vi.spyOn(adminCompaniesService, 'getCompanyById').mockResolvedValue({
      success: true,
      message: 'Company retrieved successfully',
      data: { company: activeOrbit },
    });
    const statusSpy = vi
      .spyOn(adminCompaniesService, 'updateCompanyStatus')
      .mockResolvedValueOnce({
        success: true,
        message: 'Updated',
        data: { company: blockedOrbit },
      });
    const deleteSpy = vi
      .spyOn(adminCompaniesService, 'deleteCompany')
      .mockResolvedValueOnce({
        success: true,
        message: 'Deleted',
        data: null,
      });
    vi.spyOn(adminCompaniesService, 'getCompanies').mockResolvedValue(
      SAMPLE_RESPONSE,
    );

    const { memoryRouter } = renderAdminCompaniesRoute(
      store,
      '/admin/companies/comp-1',
    );

    expect(
      await screen.findByRole('heading', { name: 'Orbit Systems' }),
    ).toBeInTheDocument();

    // Block via ConfirmDialog
    await user.click(screen.getByRole('button', { name: 'Block' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Block company' }));
    expect(statusSpy).toHaveBeenCalledWith('comp-1', true);
    expect(await screen.findByText('Blocked')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Unblock' })).toBeInTheDocument();

    // Navigate to company jobs route
    await user.click(screen.getByRole('button', { name: /View list/i }));
    expect(memoryRouter.state.location.pathname).toBe(
      '/admin/companies/comp-1/jobs',
    );
    expect(
      await screen.findByText('No job listings yet'),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole('link', { name: /Back to company details/i }),
    );
    expect(
      await screen.findByRole('heading', { name: 'Orbit Systems' }),
    ).toBeInTheDocument();

    // Delete via ConfirmDialog
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await user.click(screen.getByRole('button', { name: 'Delete company' }));
    expect(deleteSpy).toHaveBeenCalledWith('comp-1');
    expect(
      await screen.findByRole('heading', { name: 'Company verification' }),
    ).toBeInTheDocument();
    expect(memoryRouter.state.location.pathname).toBe(ROUTES.ADMIN_COMPANIES);
  });

  it('shows not found state when /admin/companies/:companyId returns 404', async () => {
    const store = createTestStore();
    seedAuthenticatedUser(store, 'ADMIN');
    const notFoundError: NormalizedApiError = {
      kind: API_ERROR_KINDS.HTTP,
      message: 'Company not found',
      status: 404,
      isCancelled: false,
      originalError: new Error('Not found'),
    };
    vi.spyOn(adminCompaniesService, 'getCompanyById').mockRejectedValueOnce(
      notFoundError,
    );

    renderAdminCompaniesRoute(store, '/admin/companies/missing-id');
    expect(await screen.findByText('Company not found')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Back to companies/i }),
    ).toBeInTheDocument();
  });

  it('allows retry on transient API failure', async () => {
    const user = userEvent.setup();
    const store = createTestStore();
    seedAuthenticatedUser(store, 'ADMIN');

    const networkError: NormalizedApiError = {
      kind: API_ERROR_KINDS.NETWORK,
      message: 'Gateway unavailable',
      isCancelled: false,
      originalError: new Error('Network error'),
    };
    const spy = vi
      .spyOn(adminCompaniesService, 'getCompanies')
      .mockRejectedValueOnce(networkError)
      .mockResolvedValueOnce(SAMPLE_RESPONSE);

    renderAdminCompaniesRoute(store);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Gateway unavailable',
    );

    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Orbit Systems')).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('resets the navbar header when navigating from /admin/company to /admin/profile', async () => {
    const user = userEvent.setup();
    const store = createTestStore();
    seedAuthenticatedUser(store, 'ADMIN');
    vi.spyOn(adminCompaniesService, 'getCompanies').mockResolvedValue(
      SAMPLE_RESPONSE,
    );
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

  it('paginates companies at 20 per page and resets to page 1 when filters change', async () => {
    const user = userEvent.setup();
    const store = createTestStore();
    seedAuthenticatedUser(store, 'ADMIN');

    const paginatedCompanies = Array.from({ length: 25 }, (_, index) => {
      const num = index + 1;
      return {
        id: `comp-${num}`,
        name: `Company ${String(num).padStart(2, '0')}`,
        email: `hr@company${num}.com`,
        domain: `company${num}.com`,
        accountStatus: 'UNVERIFIED',
        status: 'pending' as const,
        createdAt: '2026-02-01T10:00:00.000Z',
        updatedAt: '2026-02-01T10:00:00.000Z',
      };
    });

    vi.spyOn(adminCompaniesService, 'getCompanies').mockResolvedValue({
      success: true,
      message: 'Companies retrieved successfully',
      data: {
        stats: { total: 25, verified: 0, pending: 25, rejected: 0, flagged: 0 },
        companies: paginatedCompanies,
      },
    });

    renderAdminCompaniesRoute(store);

    expect(await screen.findByText('Company 01')).toBeInTheDocument();
    expect(screen.getByText('Company 20')).toBeInTheDocument();
    expect(screen.queryByText('Company 21')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Company 21')).toBeInTheDocument();
    expect(screen.getByText('Company 25')).toBeInTheDocument();
    expect(screen.queryByText('Company 01')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Previous' }));
    expect(screen.getByText('Company 01')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '2' }));
    expect(screen.getByText('Company 21')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Search platform'), 'Company 01');
    expect(screen.getByText('Company 01')).toBeInTheDocument();
    expect(screen.queryByText('Company 21')).not.toBeInTheDocument();
  });
});
