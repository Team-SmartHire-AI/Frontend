import { useCallback, useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { resetAdminProfile } from '../features/admin';
import { logoutThunk } from '../features/auth';
import { ROUTES } from '../router/routes';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { AdminNavbar } from './components/AdminNavbar';
import { AdminSidebar } from './components/AdminSidebar';

export const AdminLayout = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const authUser = useAppSelector((state) => state.auth.user);
  const adminProfile = useAppSelector((state) => state.adminProfile.profile);
  const adminName = adminProfile?.name ?? authUser?.name ?? 'Super Admin';

  const handleSignOut = useCallback(async () => {
    setSigningOut(true);
    try {
      await dispatch(logoutThunk());
      dispatch(resetAdminProfile());
      navigate(ROUTES.ADMIN_LOGIN, { replace: true });
    } finally {
      setSigningOut(false);
    }
  }, [dispatch, navigate]);

  return (
    <div className="min-h-screen flex bg-[#f6f7fc] text-[#101b35]">
      <AdminSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <AdminNavbar
          adminName={adminName}
          signingOut={signingOut}
          onMenuToggle={() => setSidebarOpen((prev) => !prev)}
          onSignOut={handleSignOut}
        />

        <main className="flex-1 p-4 sm:p-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
