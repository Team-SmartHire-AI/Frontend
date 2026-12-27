import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAppSelector } from '../store/hooks';
import { ROUTES } from './routes';

interface GuardProps {
  children: ReactNode;
}

export const ProtectedRoute = ({ children }: GuardProps) => {
  const { isAuthenticated, accessToken, user } = useAppSelector((state) => state.auth);
  const hasSession = isAuthenticated && Boolean(accessToken);

  if (!hasSession) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  if (user?.role === 'ADMIN' && user.status === 'ACTIVE') return <Navigate to={ROUTES.ADMIN_DASHBOARD} replace />;
  return <>{children}</>;
};

export const GuestOnlyRoute = ({ children }: GuardProps) => {
  const { isAuthenticated, accessToken, user } = useAppSelector((state) => state.auth,);
  const hasSession = isAuthenticated && Boolean(accessToken);

  if (hasSession) {
    return <Navigate to={ROUTES.HOME} replace />;
  }

  if (user?.status === 'UNVERIFIED') {
    return (
      <Navigate
        to={ROUTES.VERIFY_EMAIL}
        state={{ email: user.email }}
        replace
      />
    );
  }

  return <>{children}</>;
};

export const VerifyEmailRoute = ({ children }: GuardProps) => {
  const { isAuthenticated, accessToken } = useAppSelector((state) => state.auth);
  const hasSession = isAuthenticated && Boolean(accessToken);

  if (hasSession) {
    return <Navigate to={ROUTES.HOME} replace />;
  }

  return <>{children}</>;
};
