import { Link } from 'react-router-dom';

interface OrganizationNavbarProps {
  title?: string;
  organizationName: string;
  profileTo?: string;
  loggingOut?: boolean;
  onMenuToggle: () => void;
  onLogout: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'OR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const OrganizationNavbar = ({
  title = 'Organization portal',
  organizationName,
  profileTo,
  loggingOut = false,
  onMenuToggle,
  onLogout,
}: OrganizationNavbarProps) => {
  const initials = getInitials(organizationName);

  const profileBadge = (
    <div className="flex items-center gap-2.5 rounded-xl px-2 py-1">
      <span
        aria-label="Organization profile"
        className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e3f7f4] text-xs font-bold text-[#0d8a7a]"
      >
        {initials}
      </span>
      <span className="hidden text-xs font-semibold text-[#101b35] sm:inline">
        {organizationName}
      </span>
    </div>
  );

  return (
    <header className="sticky top-0 z-20 border-b border-[#e6eaf3] bg-[#ffffff] px-4 py-3.5 sm:px-8">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onMenuToggle}
            aria-label="Toggle navigation menu"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#e6eaf3] text-[#101b35] hover:bg-[#f3f5fa] lg:hidden"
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

          <h1 className="text-lg font-bold tracking-tight text-[#101b35] sm:text-xl">
            {title}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {profileTo ? (
            <Link
              to={profileTo}
              className="rounded-xl transition-colors hover:bg-[#f3f5fa]"
            >
              {profileBadge}
            </Link>
          ) : (
            profileBadge
          )}

          <button
            type="button"
            disabled={loggingOut}
            onClick={onLogout}
            className="cursor-pointer rounded-lg border border-[#dce1eb] bg-[#ffffff] px-3 py-1.5 text-xs font-semibold text-[#101b35] transition-colors hover:bg-[#f3f5fa] disabled:opacity-50"
          >
            {loggingOut ? 'Logging out…' : 'Logout'}
          </button>
        </div>
      </div>
    </header>
  );
};
