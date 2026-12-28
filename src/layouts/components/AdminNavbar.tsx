import { Link } from 'react-router-dom';
import { ROUTES } from '../../router/routes';

interface AdminNavbarProps {
  title?: string;
  subtitle?: string;
  adminName: string;
  signingOut?: boolean;
  onMenuToggle: () => void;
  onSignOut: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const AdminNavbar = ({
  title = 'Platform administration',
  subtitle = 'Monitor SmartHire activity, trust, and account settings.',
  adminName,
  signingOut = false,
  onMenuToggle,
  onSignOut,
}: AdminNavbarProps) => {
  const initials = getInitials(adminName);

  return (
    <header className="sticky top-0 z-20 border-b border-[#e6eaf3] bg-[#ffffff] px-4 py-3.5 sm:px-8">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onMenuToggle}
            aria-label="Toggle navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#e6eaf3] text-[#101b35] hover:bg-[#f3f5fa] lg:hidden cursor-pointer"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>

          <div>
            <h1 className="text-base font-bold text-[#101b35] sm:text-lg">
              {title}
            </h1>
            <p className="hidden text-xs text-[#64748b] sm:block">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">


          <Link
            to={ROUTES.ADMIN_PROFILE}
            className="flex items-center gap-2.5 rounded-xl px-2 py-1 transition-colors hover:bg-[#f3f5fa]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e8e5ff] text-xs font-bold text-[#5948ce]">
              {initials}
            </span>
            <span className="hidden text-xs font-semibold text-[#101b35] sm:inline">
              {adminName}
            </span>
          </Link>

          <button
            type="button"
            disabled={signingOut}
            onClick={onSignOut}
            className="cursor-pointer rounded-lg border border-[#dce1eb] bg-[#ffffff] px-3 py-1.5 text-xs font-semibold text-[#101b35] transition-colors hover:bg-[#f3f5fa] disabled:opacity-50"
          >
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </div>
    </header>
  );
};
