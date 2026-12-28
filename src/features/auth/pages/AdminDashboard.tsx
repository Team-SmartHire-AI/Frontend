import { isAccessDenied } from '../../../services/api/refresh';
import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { ROUTES } from '../../../router/routes';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { adminService, isActiveAdmin } from '../services/admin.service';
import { authService } from '../services/auth.service';
import { logout } from '../store/authSlice';
import type { AuthUser } from '../types/auth.types';

export function AdminDashboard() {
  const { user, isAuthenticated, accessToken } = useAppSelector((state) => state.auth);
  if (!isAuthenticated || !accessToken || !user)
    return <Navigate replace to={ROUTES.ADMIN_LOGIN} />;
  if (!isActiveAdmin(user)) return <Navigate replace to={ROUTES.HOME} />;
  return <VerifiedWorkspace key={user.id} id={user.id} />;
}

function VerifiedWorkspace({ id }: { id: string }) {
  const dispatch = useAppDispatch();
  const [profile, setProfile] = useState<AuthUser | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');

  const [attempt, setAttempt] = useState(0);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const request = new AbortController();
    const { signal } = request;
    void adminService
      .me(signal)
      .then((admin) => {
        if (signal.aborted) return;
        if (!isActiveAdmin(admin) || admin.id !== id) dispatch(logout());
        else setProfile(admin);
      })
      .catch((failure) => {
        if (signal.aborted) return;
        if (isAccessDenied(failure)) dispatch(logout());
        else setUnavailable(true);
      });
    return () => request.abort();
  }, [dispatch, id, attempt]);

  async function signOut() {
    setSigningOut(true);
    try {
      await authService.logout();
      dispatch(logout());
    } catch {
      setError('Sign-out failed. Please check your connection and try again.');
      setSigningOut(false);
    }
  }

  if (unavailable)
    return (
      <main className="mx-auto max-w-lg p-10">
        <p role="alert">
          Unable to verify administrator access. Check your connection and try again.
        </p>
        <button
          type="button"
          className="mt-4 rounded-lg bg-[#5948ce] px-5 py-2 text-white"
          onClick={() => {
            setUnavailable(false);
            setAttempt((value) => value + 1);
          }}
        >
          Retry
        </button>
      </main>
    );
  if (!profile)
    return (
      <main className="p-10" role="status">
        Verifying administrator access…
      </main>
    );
  return (
    <main className="min-h-svh bg-[#f6f7fc] text-[#101b35]">
      <header className="border-t-4 border-[#6c5ce7] bg-[#101b35] text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <span className="text-2xl font-bold">smartHire</span>
          <button
            type="button"
            className="cursor-pointer rounded-lg border border-slate-500 px-4 py-2 hover:bg-slate-700"
            disabled={signingOut}
            onClick={signOut}
          >
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </header>
      <section className="mx-auto max-w-5xl px-6 py-12">
        {error && (
          <p className="mb-5 text-red-800" role="alert">
            {error}
          </p>
        )}
        <p className="text-xs font-bold tracking-widest text-[#5948ce]">ADMIN CONSOLE</p>
        <h1 className="mt-3 text-3xl font-bold">Welcome, {profile.name}</h1>
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-7">
          <h2 className="text-lg font-semibold">Administrator account</h2>
          <dl className="mt-6 grid gap-6 sm:grid-cols-[2fr_1fr_1fr]">
            <div>
              <dt className="text-sm text-slate-600">Work email</dt>
              <dd className="mt-2 break-all">{profile.email}</dd>
            </div>
            <div>
              <dt className="text-sm text-slate-600">Role</dt>
              <dd className="mt-2">{profile.role}</dd>
            </div>
            <div>
              <dt className="text-sm text-slate-600">Account status</dt>
              <dd className="mt-2 inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                {profile.status}
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </main>
  );
}
