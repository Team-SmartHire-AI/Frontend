import { Navigate } from 'react-router-dom';
import { ROUTES } from '../../../router/routes';
import { useAppSelector } from '../../../store/hooks';
import { useAdminLogin } from '../hooks/useAdminLogin';
import { isActiveAdmin } from '../services/admin.service';
import { useState } from 'react';
import './AdminLoginPage.css';

const benefits = [
  ['◈', 'Platform-wide governance'],
  ['♢', 'Protected administrator access'],
  ['≡', 'Verified account status'],
];

function AdminBrand() {
  return (
    <aside className="admin-brand bg-[#101b35] text-white">
      <div className="text-[32px] font-bold leading-[38px]">smartHire</div>
      <p className="mt-4 w-[132px] rounded-full bg-[#1d3157] pl-3.5 text-[12px] font-bold leading-7 text-[#c7beff]">
        ADMIN
      </p>
      <h2 className="text-[36px] font-bold leading-[42px]">
        One secure gateway.
        <br />
        Full platform control.
      </h2>
      <p className="mt-[26px] max-w-[450px] text-[16px] leading-[19px] text-[#c7d1e2]">
        Authorized access for the people responsible for keeping SmartHire safe, reliable, and
        trusted.
      </p>
      <ul className="space-y-6">
        {benefits.map(([icon, label]) => (
          <li key={label} className="flex items-center gap-4">
            <span
              aria-hidden="true"
              className="grid size-[34px] place-items-center rounded-[9px] bg-[#1d3157] text-[17px] font-semibold text-[#c7beff]"
            >
              {icon}
            </span>
            {label}
          </li>
        ))}
      </ul>
      <div className="admin-trust relative max-w-[508px] rounded-[18px] bg-[#1d3157] px-5 pt-[46px] pb-4 sm:px-9">
        <div
          aria-hidden="true"
          className="absolute top-10 size-[120px] rounded-full bg-[#263b63]"
        />
        <div
          aria-hidden="true"
          className="relative left-0.5 mx-auto grid size-[132px] place-items-center rounded-[28px] bg-[#6c5ce7] text-[48px] font-bold"
        >
          <span className="-translate-y-1.5">✓</span>
        </div>
        <p className="mt-3.5 text-[18px] font-semibold leading-[22px]">
          Trust starts with secure access
        </p>
        <p className="mt-2 text-[13px] leading-[16px] text-[#b9c5d8]">
          Role-based permissions · Server-verified sessions
        </p>
      </div>
      <footer className="text-[12px] leading-[18px] text-[#95a4bd]">
        © 2026 SmartHire AI · Secure administrator console
      </footer>
    </aside>
  );
}

export function AdminLoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const { submit, pending, error } = useAdminLogin();
  const { user, accessToken, isAuthenticated } = useAppSelector((state) => state.auth);
  if (isAuthenticated && accessToken) {
    return (
      <Navigate replace to={isActiveAdmin(user) ? ROUTES.ADMIN_DASHBOARD : ROUTES.HOME} />
    );
  }
  return (
    <main className="admin-login bg-white text-[15px] text-[#172033]">
      <AdminBrand />
      <form className="admin-access" onSubmit={submit} aria-busy={pending}>
        <header>
          <p className="text-[13px] font-bold text-[#5948ce]">ADMINISTRATOR ACCESS</p>
          <h1 className="mt-5 text-[32px] font-bold leading-[38px]">Welcome back</h1>
          <p className="mt-2 text-[#58627a]">
            Sign in with your assigned platform administrator account.
          </p>
        </header>
        <h2 className="mt-12 text-xl font-bold">Sign in to Admin Console</h2>
        <label className="mt-8 block">
          Work email
          <input
            name="email"
            type="email"
            autoComplete="username"
            required
            maxLength={255}
            placeholder="admin@smarthire.io"
          />
        </label>
        <div className="admin-password relative mt-6">
          <label>
            Password
            <input
              name="password"
              autoComplete="current-password"
              required
              minLength={8}
              maxLength={20}
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
            />
          </label>
          <button
            type="button"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={() => setShowPassword((value) => !value)}
            className="cursor-pointer absolute right-1 bottom-0 grid size-12 place-items-center text-[#6f7890]"
          >
            <svg
              aria-hidden="true"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path d="M2 12Q12 -3 22 12Q12 27 2 12Z" />
              <circle cx="12" cy="12" r="3" />
              {showPassword && <path d="M3 3L21 21" />}
            </svg>
          </button>
        </div>
        {error && (
          <p role="alert" className="mt-4 text-sm text-red-800">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="mt-7 h-12 w-full rounded-[10px] bg-[#5948ce] font-semibold text-white enabled:cursor-pointer disabled:opacity-60"
        >
          {pending ? 'Signing in…' : 'Continue securely'}
        </button>
        <div className="mt-7 border-t border-[#e7eaf1] pt-5 text-[#58627a]">
          <h3 className="text-xs font-bold">RESTRICTED ACCESS</h3>
          <p className="mt-2 text-sm">
            Only approved administrators can sign in. Contact your platform operator for
            account access or password assistance.
          </p>
        </div>
      </form>
    </main>
  );
}
