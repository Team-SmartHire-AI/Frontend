import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { AdminDashboard } from '../../../../src/features/auth/pages/AdminDashboard';
import { adminService } from '../../../../src/features/auth/services/admin.service';
import { refreshSessionThunk } from '../../../../src/features/auth/store/authThunk';
import { ROUTES } from '../../../../src/router/routes';
import { createTestStore, render, screen, userEvent } from '../../../test-utils';

function openDashboard(role: string, status = 'ACTIVE') {
  const store = createTestStore();
  const user = {
    id: crypto.randomUUID(),
    name: role,
    email: crypto.randomUUID() + '@example.invalid',
    role,
    status,
  };
  store.dispatch(
    refreshSessionThunk.fulfilled(
      { user, accessToken: crypto.randomUUID() },
      crypto.randomUUID(),
      undefined,
    ),
  );
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[ROUTES.ADMIN_DASHBOARD]}>
        <Routes>
          <Route path={ROUTES.ADMIN_DASHBOARD} element={<AdminDashboard />} />
          <Route path={ROUTES.ADMIN_LOGIN} element={<p>Sign in again</p>} />
          <Route path={ROUTES.HOME} element={<p>Home</p>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
  return { store, user };
}

it.each([
  ['CANDIDATE', 'ACTIVE'],
  ['RECRUITER', 'ACTIVE'],
  ['ADMIN', 'SUSPENDED'],
])('blocks %s with status %s before loading the admin profile', async (role, status) => {
  const me = vi.spyOn(adminService, 'me');
  openDashboard(role, status);
  expect(await screen.findByText('Home')).toBeInTheDocument();
  expect(me).not.toHaveBeenCalled();
});

it('clears a revoked admin session without displaying the cached profile', async () => {
  vi.spyOn(adminService, 'me').mockRejectedValueOnce({ status: 403 });
  const { store, user } = openDashboard('ADMIN');
  expect(screen.queryByText(user.email)).not.toBeInTheDocument();
  expect(await screen.findByText('Sign in again')).toBeInTheDocument();
  expect(store.getState().auth.accessToken).toBeNull();
});

it('keeps the session during an outage and verifies only on explicit retry', async () => {
  const me = vi.spyOn(adminService, 'me').mockRejectedValueOnce({ status: 503 });
  const { store, user } = openDashboard('ADMIN');
  await screen.findByRole('alert');
  expect(store.getState().auth.isAuthenticated).toBe(true);
  expect(screen.queryByText(user.email)).not.toBeInTheDocument();
  me.mockResolvedValue(user);
  await userEvent.setup().click(screen.getByRole('button', { name: 'Retry' }));
  await screen.findByText(user.email);
  window.dispatchEvent(new Event('focus'));
  expect(me).toHaveBeenCalledTimes(2);
});
