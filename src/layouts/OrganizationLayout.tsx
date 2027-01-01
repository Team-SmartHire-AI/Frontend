import { useCallback, useState, type ReactNode } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { logoutThunk } from '../features/auth';
import { ROUTES } from '../router/routes';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { OrganizationNavbar } from './components/OrganizationNavbar';
import { OrganizationSidebar } from './components/OrganizationSidebar';

interface OrganizationLayoutProps {
  children?: ReactNode;
}

export const OrganizationLayout = ({ children }: OrganizationLayoutProps) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const authUser = useAppSelector((state) => state.auth.user);
  const organizationProfileName = useAppSelector(
    (state) => state.organizationProfile.profile?.name,
  );
  const organizationName =
    organizationProfileName ?? authUser?.name ?? 'Organization';

  const handleLogout = useCallback(async () => {
    setLoggingOut(true);
    try {
      await dispatch(logoutThunk());
      navigate(ROUTES.LOGIN, { replace: true });
    } finally {
      setLoggingOut(false);
    }
  }, [dispatch, navigate]);

  return (
    <div className="min-h-screen flex bg-[#f6f7fc] text-[#101b35]">
      <OrganizationSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <OrganizationNavbar
          organizationName={organizationName}
          profileTo={ROUTES.ORGANIZATION_PROFILE}
          loggingOut={loggingOut}
          onMenuToggle={() => setSidebarOpen((prev) => !prev)}
          onLogout={handleLogout}
        />

        <main className="flex-1 p-4 sm:p-8">
          <div className="mx-auto max-w-6xl">{children ?? <Outlet />}</div>
        </main>
      </div>
    </div>
  );
};
