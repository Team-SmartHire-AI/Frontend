import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { CandidateRouteGuard } from '../../../src/router/CandidateRouteGuard';
import { ROUTES } from '../../../src/router/routes';
import { rootReducer } from '../../../src/store/rootReducer';

function renderGuard(authState: {
  isAuthenticated: boolean;
  accessToken: string | null;
  user: {
    id: string;
    name: string;
    email: string;
    role: 'CANDIDATE' | 'RECRUITER' | 'ADMIN';
    status: 'ACTIVE' | 'UNVERIFIED' | 'SUSPENDED';
  } | null;
}) {
  const store = configureStore({
    reducer: rootReducer,
    preloadedState: {
      auth: {
        user: authState.user,
        accessToken: authState.accessToken,
        isAuthenticated: authState.isAuthenticated,
        loading: false,
        error: null,
        otpEmail: null,
        otpPurpose: null,
        resetToken: null,
        userRole: null,
        sessionGeneration: 0,
        pendingVerificationEmail: null,
        otpResentMessage: null,
      },
    },
  });

  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[ROUTES.CANDIDATE_PROFILE]}>
        <Routes>
          <Route path={ROUTES.LOGIN} element={<div>Login Page</div>} />
          <Route path={ROUTES.HOME} element={<div>Home Page</div>} />
          <Route
            path={ROUTES.ADMIN_DASHBOARD}
            element={<div>Admin Dashboard</div>}
          />
          <Route element={<CandidateRouteGuard />}>
            <Route
              path={ROUTES.CANDIDATE_PROFILE}
              element={<div>Candidate Profile</div>}
            />
          </Route>
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
}

describe('CandidateRouteGuard', () => {
  it('redirects unauthenticated users to login', () => {
    renderGuard({ isAuthenticated: false, accessToken: null, user: null });
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('redirects RECRUITER users to home', () => {
    renderGuard({
      isAuthenticated: true,
      accessToken: 'token',
      user: {
        id: '2',
        name: 'Recruiter',
        email: 'r@example.com',
        role: 'RECRUITER',
        status: 'ACTIVE',
      },
    });
    expect(screen.getByText('Home Page')).toBeInTheDocument();
  });

  it('redirects active ADMIN users to admin dashboard', () => {
    renderGuard({
      isAuthenticated: true,
      accessToken: 'token',
      user: {
        id: '3',
        name: 'Admin',
        email: 'a@example.com',
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    });
    expect(screen.getByText('Admin Dashboard')).toBeInTheDocument();
  });

  it('allows CANDIDATE users to access candidate profile routes', () => {
    renderGuard({
      isAuthenticated: true,
      accessToken: 'token',
      user: {
        id: '1',
        name: 'Candidate',
        email: 'c@example.com',
        role: 'CANDIDATE',
        status: 'ACTIVE',
      },
    });
    expect(screen.getByText('Candidate Profile')).toBeInTheDocument();
  });
});
