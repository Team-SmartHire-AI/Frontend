import { describe, expect, it, vi } from 'vitest';
import { LoginPage } from '../../../../src/features/auth';
import { authService } from '../../../../src/features/auth/services/auth.service';
import { ROUTES } from '../../../../src/router/routes';
import {
  renderWithProviders,
  screen,
  userEvent,
  waitFor,
} from '../../../test-utils';

describe('LoginPage', () => {
  it('renders email and password fields and a link to /register', () => {
    renderWithProviders(<LoginPage />, { route: ROUTES.LOGIN });

    expect(
      screen.getByRole('heading', { name: 'Welcome back' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Create an account' }),
    ).toHaveAttribute('href', ROUTES.REGISTER);
  });

  it('submits normalized credentials and displays signed-in state on success', async () => {
    const user = userEvent.setup();
    const loginSpy = vi.spyOn(authService, 'login').mockResolvedValueOnce({
      success: true,
      message: 'Signed in successfully',
      data: {
        user: {
          id: 'user-1',
          name: 'Jane Doe',
          email: 'jane@example.com',
          status: 'UNVERIFIED',
        },
        accessToken: 'jwt.access.token',
      },
    });

    renderWithProviders(<LoginPage />, { route: ROUTES.LOGIN });

    await user.type(screen.getByLabelText('Email'), ' JANE@Example.com ');
    await user.type(screen.getByLabelText('Password'), 'Password1');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(loginSpy).toHaveBeenCalledWith({
        email: 'jane@example.com',
        password: 'Password1',
      });
    });

    expect(
      await screen.findByText('Welcome back, Jane Doe (jane@example.com).'),
    ).toBeInTheDocument();
  });

  it('displays server error alert when login fails', async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, 'login').mockRejectedValueOnce(
      new Error('Invalid email or password'),
    );

    renderWithProviders(<LoginPage />, { route: ROUTES.LOGIN });

    await user.type(screen.getByLabelText('Email'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), 'WrongPass1');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(
      await screen.findByText('Invalid email or password'),
    ).toBeInTheDocument();
  });

  it('enforces the registration password policy on login client validation', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />, { route: ROUTES.LOGIN });

    await user.type(screen.getByLabelText('Email'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), '123456');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(
      await screen.findByText(
        'Use at least 8 characters with a letter and a number',
      ),
    ).toBeInTheDocument();
  });
});
