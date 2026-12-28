import type { ReactNode } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { isActiveAdmin } from '../features/auth/services/admin.service';
import { useAppSelector } from '../store/hooks';
import { ROUTES } from './routes';

interface AdminRouteGuardProps {
  children?: ReactNode;
}

export const AdminRouteGuard = ({ children }: AdminRouteGuardProps) => {
  const { isAuthenticated, accessToken, user } = useAppSelector(
    (state) => state.auth,
  );

  if (!isAuthenticated || !accessToken || !user) {
    return <Navigate to={ROUTES.ADMIN_LOGIN} replace />;
  }

  if (!isActiveAdmin(user)) {
    return <Navigate to={ROUTES.HOME} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
};
