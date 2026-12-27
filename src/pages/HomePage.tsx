import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui';
import { logoutThunk } from '../features/auth';
import { ROUTES } from '../router/routes';
import { useAppDispatch, useAppSelector } from '../store/hooks';

export const HomePage = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const loading = useAppSelector((state) => state.auth.loading);

  const handleLogout = useCallback(async () => {
    await dispatch(logoutThunk());
    navigate(ROUTES.LOGIN, { replace: true });
  }, [dispatch, navigate]);

  return (
    <main className="min-h-screen bg-[#f7f8fb] text-[#1d3157] flex flex-col items-center justify-center gap-6 p-6">
      <h1 className="text-3xl font-bold tracking-tight">SmartHire AI</h1>
      <Button
        type="button"
        variant="purple"
        size="md"
        loading={loading}
        onClick={() => {
          void handleLogout();
        }}
      >
        Logout
      </Button>
    </main>
  );
};
