import { useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui';
import { logoutThunk } from '../features/auth';
import { ROUTES } from '../router/routes';
import { useAppDispatch, useAppSelector } from '../store/hooks';

export const HomePage = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const loading = useAppSelector((state) => state.auth.loading);
  const user = useAppSelector((state) => state.auth.user);

  const handleLogout = useCallback(async () => {
    await dispatch(logoutThunk());
    navigate(ROUTES.LOGIN, { replace: true });
  }, [dispatch, navigate]);

  return (
    <main className="min-h-screen bg-[#f7f8fb] text-[#1d3157] flex flex-col items-center justify-center gap-6 p-6">
      <h1 className="text-3xl font-bold tracking-tight">SmartHire AI</h1>
      <div className="flex flex-wrap items-center justify-center gap-3">
        {user?.role === 'CANDIDATE' && (
          <Link
            to={ROUTES.CANDIDATE_RESUMES}
            className="inline-flex items-center justify-center rounded-lg bg-[#5948ce] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4636b2]"
          >
            Manage resumes
          </Link>
        )}
        <Button
          type="button"
          variant="neutral"
          size="md"
          loading={loading}
          onClick={() => {
            void handleLogout();
          }}
        >
          Logout
        </Button>
      </div>
    </main>
  );
};
