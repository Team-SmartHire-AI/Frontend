import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RecruiterRegisterPage } from '../../../../src/features/auth';
import { authService } from '../../../../src/features/auth/services/auth.service';
import { ROUTES } from '../../../../src/router/routes';
import { API_ERROR_KINDS } from '../../../../src/services/api/constants/axios.constants';
import type { NormalizedApiError } from '../../../../src/services/api/types/axios.types';
import { createTestStore, render, screen, userEvent, waitFor } from '../../../test-utils';

describe('RecruiterRegisterPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('navigates to the OTP verification page when recruiter registration succeeds', async () => {
    const user = userEvent.setup();
    const registerSpy = vi
      .spyOn(authService, 'registerRecruiter')
      .mockResolvedValueOnce({
        success: true,
        message: 'Registered successfully',
        data: {
          user: {
            id: 'rec-1',
            name: 'Acme Corp',
            email: 'hr@acme.com',
            role: 'RECRUITER',
            status: 'UNVERIFIED',
          },
        },
      });

    const testStore = createTestStore();
    const memoryRouter = createMemoryRouter(
      [
        { path: ROUTES.RECRUITER_REGISTER, element: <RecruiterRegisterPage /> },
        { path: ROUTES.VERIFY_EMAIL, element: <div>OTP Verification Page</div> },
      ],
      { initialEntries: [ROUTES.RECRUITER_REGISTER] },
    );

    render(
      <Provider store={testStore}>
        <RouterProvider router={memoryRouter} />
      </Provider>,
    );

    await user.type(screen.getByLabelText('Company name'), 'Acme Corp');
    await user.type(screen.getByLabelText('Email'), 'hr@acme.com');
    await user.type(screen.getByLabelText('Password'), 'Password@123');
    await user.type(screen.getByLabelText('Confirm password'), 'Password@123');
    await user.click(
      screen.getByRole('button', { name: 'Create company account' }),
    );

    await waitFor(() => {
      expect(registerSpy).toHaveBeenCalledWith({
        companyName: 'Acme Corp',
        email: 'hr@acme.com',
        password: 'Password@123',
      });
    });

    expect(
      await screen.findByText('OTP Verification Page'),
    ).toBeInTheDocument();
  });

  it('displays the API error when recruiter registration fails', async () => {
    const user = userEvent.setup();
    const apiError: NormalizedApiError = {
      kind: API_ERROR_KINDS.HTTP,
      message: 'Email is already registered',
      status: 409,
      data: {
        success: false,
        message: 'Email is already registered',
        error: { code: 'CONFLICT' },
      },
      isCancelled: false,
      originalError: new Error('Conflict'),
    };

    vi.spyOn(authService, 'registerRecruiter').mockRejectedValueOnce(apiError);

    const testStore = createTestStore();
    const memoryRouter = createMemoryRouter(
      [
        { path: ROUTES.RECRUITER_REGISTER, element: <RecruiterRegisterPage /> },
        { path: ROUTES.VERIFY_EMAIL, element: <div>OTP Verification Page</div> },
      ],
      { initialEntries: [ROUTES.RECRUITER_REGISTER] },
    );

    render(
      <Provider store={testStore}>
        <RouterProvider router={memoryRouter} />
      </Provider>,
    );

    await user.type(screen.getByLabelText('Company name'), 'Acme Corp');
    await user.type(screen.getByLabelText('Email'), 'hr@acme.com');
    await user.type(screen.getByLabelText('Password'), 'Password@123');
    await user.type(screen.getByLabelText('Confirm password'), 'Password@123');
    await user.click(
      screen.getByRole('button', { name: 'Create company account' }),
    );

    expect(
      await screen.findByText('Email is already registered'),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('OTP Verification Page'),
    ).not.toBeInTheDocument();
  });
});
