import { Link, NavLink } from 'react-router-dom';
import { ROUTES } from '../../router/routes';
import { CANDIDATE_SIDEBAR_ITEMS } from '../../features/candidate/constants/sidebar.constants';

export function CandidateSidebar({ close }: { close: () => void }) {
  return (
    <nav
      aria-label="Candidate workspace"
      className="flex min-h-full flex-col bg-[#18213c] px-3.5 py-8 text-[14px] font-medium text-[#d1d9ed]"
    >
      <div className="px-3.5">
        <div className="text-[25px] font-bold tracking-tight text-white">smartHire</div>
        <span className="mt-3 block w-fit rounded-full bg-[#303e64] py-1.5 pl-2.5 pr-8 text-[11px] text-[#c1caff]">
          CANDIDATE
        </span>
      </div>
      <div className="mt-8 mb-3 px-3 text-[10px] text-[#acbad7]">WORKSPACE</div>
      {CANDIDATE_SIDEBAR_ITEMS.map(([Icon, label, to]) => (
        <NavLink
          key={to}
          to={to}
          end={to === ROUTES.HOME}
          onClick={close}
          className={({ isActive }) =>
            'flex h-10 items-center gap-3.5 rounded-xl px-3.5 mb-1.5 hover:bg-[#253258] ' +
            (isActive ? 'bg-[#253258] font-bold text-white' : '')
          }
        >
          <Icon size={17} />
          {label}
        </NavLink>
      ))}
      <div className="mx-2 mt-10 border-t border-[#53607b] px-1.5 pt-6 pb-10 xl:mt-18">
        <div className="mb-4 text-[10px] text-[#acbad7]">NEED A HAND?</div>
        <Link to={ROUTES.CANDIDATE_HELP} onClick={close}>
          Help &amp; support
        </Link>
      </div>
      <Link
        to={ROUTES.CANDIDATE_PROFILE}
        onClick={close}
        className="mx-1 mt-auto rounded-2xl bg-[#243156] px-4 pt-5 pb-9 text-left hover:bg-[#303e64]"
      >
        <strong className="text-[13px] tracking-tight text-white">
          Make your profile stand out
        </strong>
        <span className="mt-2 block text-xs">Complete your profile to get better job matches.</span>
      </Link>
    </nav>
  );
}
