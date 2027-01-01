import type { ReactNode } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAppSelector } from '../store/hooks';
import { ROUTES } from './routes';

interface CandidateRouteGuardProps {
  children?: ReactNode;
}

export const CandidateRouteGuard = ({
  children,
}: CandidateRouteGuardProps) => {
  const { isAuthenticated, accessToken, user } = useAppSelector(
    (state) => state.auth,
  );

  if (!isAuthenticated || !accessToken || !user) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  if (user.role !== 'CANDIDATE') {
    if (user.role === 'ADMIN' && user.status === 'ACTIVE') {
      return <Navigate to={ROUTES.ADMIN_DASHBOARD} replace />;
    }
    return <Navigate to={ROUTES.HOME} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
};
