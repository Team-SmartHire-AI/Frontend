import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { RecruiterRouteGuard } from '../../../src/router/RecruiterRouteGuard';
import { ROUTES } from '../../../src/router/routes';
import { rootReducer } from '../../../src/store/rootReducer';

function renderGuard(authState: {
  isAuthenticated: boolean;
  accessToken: string | null;
  user: { id: string; name: string; email: string; role: 'CANDIDATE' | 'RECRUITER' | 'ADMIN'; status: 'ACTIVE' | 'UNVERIFIED' | 'SUSPENDED' } | null;
}) {
  const store = configureStore({
    reducer: rootReducer,
    preloadedState: {
      auth: {
        ...rootReducer.auth(undefined, { type: "@@INIT" }),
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
      <MemoryRouter initialEntries={[ROUTES.ORGANIZATION_PROFILE]}>
        <Routes>
          <Route path={ROUTES.LOGIN} element={<div>Login Page</div>} />
          <Route path={ROUTES.HOME} element={<div>Home Page</div>} />
          <Route
            path={ROUTES.ADMIN_DASHBOARD}
            element={<div>Admin Dashboard</div>}
          />
          <Route element={<RecruiterRouteGuard />}>
            <Route
              path={ROUTES.ORGANIZATION_PROFILE}
              element={<div>Organization Profile</div>}
            />
          </Route>
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
}

describe('RecruiterRouteGuard', () => {
  it('redirects unauthenticated users to login', () => {
    renderGuard({ isAuthenticated: false, accessToken: null, user: null });
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('redirects CANDIDATE users to home', () => {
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
    expect(screen.getByText('Home Page')).toBeInTheDocument();
  });

  it('allows RECRUITER users to access organization routes', () => {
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
    expect(screen.getByText('Organization Profile')).toBeInTheDocument();
  });
});
