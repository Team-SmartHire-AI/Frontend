import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { authService } from '../../../src/features/auth/services/auth.service';
import { loginThunk } from '../../../src/features/auth/store/authThunk';
import { OrganizationLayout } from '../../../src/layouts';
import { ROUTES } from '../../../src/router/routes';
import { createTestStore, render, screen, userEvent } from '../../test-utils';

describe('OrganizationLayout', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders organization sidebar, navbar with Organization portal title, profile icon, logout button, and outlet content', async () => {
    const user = userEvent.setup();
    const store = createTestStore();
    store.dispatch(
      loginThunk.fulfilled(
        {
          accessToken: 'recruiter-token',
          user: {
            id: 'org-1',
            name: 'Nexa Labs',
            email: 'hr@nexalabs.com',
            role: 'RECRUITER',
            status: 'ACTIVE',
          },
        },
        'req-1',
        { email: 'hr@nexalabs.com', password: 'Password@123' },
      ),
    );

    const logoutSpy = vi
      .spyOn(authService, 'logout')
      .mockResolvedValueOnce(undefined);

    const memoryRouter = createMemoryRouter(
      [
        {
          element: <OrganizationLayout />,
          children: [
            { path: '/organization', element: <div>Organization Content</div> },
          ],
        },
        { path: ROUTES.LOGIN, element: <div>Login Page</div> },
      ],
      { initialEntries: ['/organization'] },
    );

    render(
      <Provider store={store}>
        <RouterProvider router={memoryRouter} />
      </Provider>,
    );

    expect(
      screen.getByRole('heading', { name: 'Organization portal' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Organization profile')).toHaveTextContent(
      'NL',
    );
    expect(screen.getByText('Nexa Labs')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /organization profile/i }),
    ).toHaveAttribute('href', '/organization/profile');
    expect(screen.getByText('HIRING WORKSPACE')).toBeInTheDocument();
    expect(screen.getByText('Hire with confidence')).toBeInTheDocument();
    expect(screen.getByText('Organization Content')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Logout' }));
    expect(logoutSpy).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Login Page')).toBeInTheDocument();
  });
});
