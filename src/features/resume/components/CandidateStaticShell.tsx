import { useState, type ReactNode } from 'react';
import { useAppSelector } from '../../../store/hooks';

interface CandidateStaticShellProps {
  children: ReactNode;
}

const NAV_ITEMS = [
  { label: 'Overview', active: false },
  { label: 'Find jobs', active: false },
  { label: 'My applications', active: false },
  { label: 'Saved jobs', active: false },
  { label: 'Interviews', active: false },
  { label: 'Profile', active: true },
  { label: 'Notifications', active: false },
  { label: 'Account settings', active: false },
] as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Temporary static sidebar + navbar wrapper matching the design reference.
 * Swap this out once the shared candidate layout is ready.
 */
export const CandidateStaticShell = ({
  children,
}: CandidateStaticShellProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const authUser = useAppSelector((state) => state.auth.user);
  const displayName = authUser?.name ?? 'Candidate';
  const initials = getInitials(displayName);

  return (
    <div className="flex min-h-screen bg-[#f6f7fc] text-[#101b35]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#101b35]/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 shrink-0 flex-col bg-[#101b35] px-4 py-6 text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-2">
          <div className="text-2xl font-bold tracking-tight text-white">
            smartHire
          </div>
          <span className="mt-2.5 inline-flex items-center rounded-full bg-[#1e2c4d] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#c7d2fe]">
            CANDIDATE
          </span>
        </div>

        <div className="mt-7">
          <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-[#6e7d9b]">
            WORKSPACE
          </p>
          <nav className="mt-2.5 space-y-1" aria-label="Candidate navigation">
            {NAV_ITEMS.map((item) => (
              <span
                key={item.label}
                className={`flex cursor-default items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium transition-colors ${
                  item.active
                    ? 'border border-[#2e406b] bg-[#1b2b4e] text-white'
                    : 'text-[#9aa7c2]'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-current opacity-70" />
                <span>{item.label}</span>
              </span>
            ))}
          </nav>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-[#e6eaf3] bg-white px-4 py-3.5 sm:px-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setSidebarOpen((prev) => !prev)}
                aria-label="Toggle navigation menu"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#e6eaf3] text-[#101b35] hover:bg-[#f3f5fa] lg:hidden"
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              </button>

              <div className="flex items-baseline gap-4">
                <h1 className="text-lg font-bold text-[#101b35]">My profile</h1>
                <span className="hidden text-xs font-medium text-[#64748b] sm:inline">
                  Settings
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e8e5ff] text-xs font-bold text-[#5948ce]">
                {initials}
              </span>
              <span className="hidden text-xs font-semibold text-[#101b35] sm:inline">
                {displayName}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
};
