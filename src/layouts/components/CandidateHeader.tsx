import { Bell, LogOut, Menu, Search } from 'lucide-react';
import { logoutThunk } from '../../features/auth';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { Link, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../router/routes';

export function CandidateHeader({ fullName, onMenu }: { fullName: string; onMenu: () => void }) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const loading = useAppSelector((state) => state.auth.loading);
  const name = fullName.trim().split(/\s+/);
  const initials = [name[0], name.length > 1 ? name.at(-1) : '']
    .map((part) => part?.[0])
    .join('')
    .toUpperCase();
  const hour = new Date().getHours();
  return (
    <header className="flex min-h-20 items-center gap-2 border-b border-[#e6eaf2] bg-white px-4 py-3 sm:gap-4 sm:px-9">
      <button className="lg:hidden" aria-label="Open navigation" onClick={onMenu}>
        <Menu size={21} />
      </button>
      <div className="mr-auto min-w-0">
        <p className="truncate text-base font-bold tracking-tight sm:text-[22px]">
          Good {hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}, {name[0]}
        </p>
        <p className="hidden text-xs text-[#607097] sm:block">
          Here’s what’s happening with your career journey today.
        </p>
      </div>
      <Link
        aria-label="Search jobs"
        to={ROUTES.CANDIDATE_JOBS}
        className="flex h-10 items-center rounded-xl text-[12px] text-[#65769b] md:w-48 md:bg-[#f5f7fb] md:px-3"
      >
        <Search size={17} className="md:hidden" />
        <span className="hidden md:inline">Search jobs...</span>
      </Link>
      <Link
        aria-label="Notifications"
        to={ROUTES.CANDIDATE_NOTIFICATIONS}
        className="grid size-9 shrink-0 place-items-center rounded-full bg-[#f5f7fb] text-[#627297]"
      >
        <Bell size={16} />
      </Link>
      <Link
        aria-label="Account settings"
        to={ROUTES.CANDIDATE_SETTINGS}
        className="flex items-center gap-2 text-xs font-bold"
      >
        <span className="grid size-10 place-items-center rounded-full bg-[#efedff] text-[#6852ec]">
          {initials}
        </span>
        <span className="hidden max-w-28 truncate xl:block">{name[0]}</span>
      </Link>
      <button
        aria-label="Logout"
        title="Logout"
        disabled={loading}
        className="p-1 text-[#627297] hover:text-indigo-700"
        onClick={async () => {
          await dispatch(logoutThunk());
          navigate(ROUTES.LOGIN, { replace: true });
        }}
      >
        <LogOut size={17} />
      </button>
    </header>
  );
}
