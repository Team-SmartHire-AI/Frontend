import { useCallback, useMemo, useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import type {
  AdminOutletContext,
  AdminPageHeader,
} from '../features/admin';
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
  const [pageHeader, setPageHeader] = useState<AdminPageHeader>({});
  const [searchQuery, setSearchQuery] = useState('');

  const authUser = useAppSelector((state) => state.auth.user);
  const adminProfile = useAppSelector((state) => state.adminProfile.profile);
  const adminName = adminProfile?.name ?? authUser?.name ?? 'Super Admin';

  const updatePageHeader = useCallback((header: AdminPageHeader) => {
    setPageHeader(header);
    setSearchQuery('');
  }, []);

  const handleSignOut = useCallback(async () => {
    setSigningOut(true);
    try {
      await dispatch(logoutThunk());
      navigate(ROUTES.ADMIN_LOGIN, { replace: true });
    } finally {
      setSigningOut(false);
    }
  }, [dispatch, navigate]);

  const outletContext = useMemo<AdminOutletContext>(
    () => ({ setPageHeader: updatePageHeader, searchQuery }),
    [updatePageHeader, searchQuery],
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#f6f7fc] text-[#101b35]">
      <AdminSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <AdminNavbar
          title={pageHeader.title}
          subtitle={pageHeader.subtitle}
          searchPlaceholder={pageHeader.searchPlaceholder}
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          adminName={adminName}
          signingOut={signingOut}
          onMenuToggle={() => setSidebarOpen((prev) => !prev)}
          onSignOut={handleSignOut}
        />

        <main className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-8">
          <div className="mx-auto max-w-6xl">
            <Outlet context={outletContext} />
          </div>
        </main>
      </div>
    </div>
  );
};