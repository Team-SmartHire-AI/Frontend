import type { ReactNode } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { CandidateLayout, OrganizationLayout } from '../layouts';
import { HomePage } from '../pages/HomePage';
import { useAppSelector } from '../store/hooks';
import { ROUTES } from './routes';

interface RecruiterRouteGuardProps {
  children?: ReactNode;
}

export const RecruiterRouteGuard = ({ children }: RecruiterRouteGuardProps) => {
  const { isAuthenticated, accessToken, user } = useAppSelector(
    (state) => state.auth,
  );

  if (!isAuthenticated || !accessToken || !user) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  if (user.role !== 'RECRUITER') {
    if (user.role === 'ADMIN' && user.status === 'ACTIVE') {
      return <Navigate to={ROUTES.ADMIN_DASHBOARD} replace />;
    }
    return <Navigate to={ROUTES.HOME} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
};

export const RoleHomeRoute = () => {
  const user = useAppSelector((state) => state.auth.user);
  if (user?.role === 'CANDIDATE' && user.status === 'ACTIVE') return <CandidateLayout />;
  if (user?.role === 'RECRUITER') {
    return (
      <OrganizationLayout>
        <HomePage />
      </OrganizationLayout>
    );
  }
  return <HomePage />;
};
