import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { CandidateRegister } from '../../../../src/features/auth';
import { authService } from '../../../../src/features/auth/services/auth.service';
import { ROUTES } from '../../../../src/router/routes';
import {
  createTestStore,
  render,
  renderWithProviders,
  screen,
  userEvent,
  waitFor,
} from '../../../test-utils';

describe('CandidateRegister', () => {
  it('loads the candidate registration form on the /register route', () => {
    const testStore = createTestStore();
    const memoryRouter = createMemoryRouter(
      [
        { path: ROUTES.REGISTER, element: <CandidateRegister /> },
        { path: ROUTES.LOGIN, element: <div>Login Page</div> },
      ],
      { initialEntries: [ROUTES.REGISTER] },
    );

    render(
      <Provider store={testStore}>
        <RouterProvider router={memoryRouter} />
      </Provider>,
    );

    expect(
      screen.getByRole('heading', { name: 'Create your account' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Full name')).toBeInTheDocument();
    expect(screen.getByLabelText('Email address')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByLabelText('Confirm password')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      ROUTES.LOGIN,
    );
    expect(screen.getByRole('link', { name: 'Register here' })).toHaveAttribute(
      'href',
      ROUTES.RECRUITER_REGISTER,
    );
  });

  it('shows validation errors for mismatched passwords and unaccepted terms', async () => {
    const user = userEvent.setup();
    renderWithProviders(<CandidateRegister />, { route: ROUTES.REGISTER });

    await user.type(screen.getByLabelText('Full name'), 'Jane Doe');
    await user.type(screen.getByLabelText('Email address'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), 'Password1');
    await user.type(screen.getByLabelText('Confirm password'), 'Password2');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByText('Passwords do not match'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('You must accept the terms to continue'),
    ).toBeInTheDocument();
  });

  it('rejects whitespace-only and too-short trimmed full name values', async () => {
    const user = userEvent.setup();
    const registerSpy = vi.spyOn(authService, 'register');
    renderWithProviders(<CandidateRegister />, { route: ROUTES.REGISTER });

    const fullNameInput = screen.getByLabelText('Full name');
    await user.type(fullNameInput, '   ');
    await user.type(screen.getByLabelText('Email address'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), 'Password1');
    await user.type(screen.getByLabelText('Confirm password'), 'Password1');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByText('Full name is required'),
    ).toBeInTheDocument();
    expect(fullNameInput).toHaveValue('');
    expect(registerSpy).not.toHaveBeenCalled();

    await user.type(fullNameInput, ' A ');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByText('Name must be at least 2 characters'),
    ).toBeInTheDocument();
    expect(fullNameInput).toHaveValue('A');
    expect(registerSpy).not.toHaveBeenCalled();
  });

  it('submits candidate registration through authService with normalized payload', async () => {
    const user = userEvent.setup();
    const registerSpy = vi
      .spyOn(authService, 'register')
      .mockResolvedValueOnce({
        success: true,
        message: 'Registered successfully',
        data: {
          user: {
            id: 'user-1',
            name: 'Jane Doe',
            email: 'jane@example.com',
            role: 'CANDIDATE',
            status: 'UNVERIFIED',
          },
        },
      });

    renderWithProviders(<CandidateRegister />, { route: ROUTES.REGISTER });

    await user.type(screen.getByLabelText('Full name'), '  Jane Doe  ');
    await user.type(
      screen.getByLabelText('Email address'),
      '  JANE@Example.com ',
    );
    await user.type(screen.getByLabelText('Password'), 'Password1');
    await user.type(screen.getByLabelText('Confirm password'), 'Password1');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => {
      expect(registerSpy).toHaveBeenCalledWith({
        fullName: 'Jane Doe',
        email: 'jane@example.com',
        password: 'Password1',
        role: 'candidate',
      });
    });
  });

  it('renders an error alert when registration fails', async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, 'register').mockRejectedValueOnce(
      new Error('Email already in use'),
    );

    renderWithProviders(<CandidateRegister />, { route: ROUTES.REGISTER });

    await user.type(screen.getByLabelText('Full name'), 'Jane Doe');
    await user.type(screen.getByLabelText('Email address'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), 'Password1');
    await user.type(screen.getByLabelText('Confirm password'), 'Password1');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByText('An unexpected error occurred. Please try again.'),
    ).toBeInTheDocument();
  });
});
