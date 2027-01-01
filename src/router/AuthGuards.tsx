import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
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

export const CandidateRouteGuard = ({ children }: GuardProps) => {
  const { isAuthenticated, accessToken, user } = useAppSelector((state) => state.auth);
  const hasSession = isAuthenticated && Boolean(accessToken);

  if (!hasSession) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  if (user?.role === 'ADMIN' && user.status === 'ACTIVE') {
    return <Navigate to={ROUTES.ADMIN_DASHBOARD} replace />;
  }

  if (user?.role !== 'CANDIDATE' || user.status !== 'ACTIVE') {
    return <Navigate to={ROUTES.HOME} replace />;
  }

  return <>{children}</>;
};

export const GuestOnlyRoute = ({ children }: GuardProps) => {
  const { isAuthenticated, accessToken, user } = useAppSelector(
    (state) => state.auth,
  );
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

export const ResetPasswordRoute = ({ children }: GuardProps) => {
  const location = useLocation();
  const { isAuthenticated, accessToken } = useAppSelector(
    (state) => state.auth,
  );
  const recoveryResetToken = useAppSelector(
    (state) => state.passwordRecovery.resetToken,
  );
  const hasSession = isAuthenticated && Boolean(accessToken);

  if (hasSession) {
    return <Navigate to={ROUTES.HOME} replace />;
  }

  const locationState = location.state as { resetToken?: unknown } | null;
  const hasRouteResetToken =
    typeof locationState?.resetToken === 'string' &&
    locationState.resetToken.trim().length > 0;

  if (!recoveryResetToken && !hasRouteResetToken) {
    return <Navigate to={ROUTES.FORGOT_PASSWORD} replace />;
  }

  return <>{children}</>;
};
