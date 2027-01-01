import '@fontsource-variable/dm-sans/index.css';
import { useRef } from 'react';
import { X } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import { HomePage } from '../pages/HomePage';
import { useAppSelector } from '../store/hooks';
import { CandidateSidebar } from './components/CandidateSidebar';
import { CandidateHeader } from './components/CandidateHeader';

export function CandidateLayout() {
  const { user, sessionGeneration } = useAppSelector((state) => state.auth);
  const drawer = useRef<HTMLDialogElement>(null);
  const close = () => drawer.current?.close();
  if (user?.role !== 'CANDIDATE' || user.status !== 'ACTIVE') return <HomePage />;

  return (
    <div
      key={sessionGeneration}
      className="candidate-shell min-h-dvh bg-[#f5f7fb] text-[#142039] lg:pl-[248px] [&_button]:cursor-pointer [&_button]:transition-colors [&_button:focus-visible]:outline-2"
      style={{ fontFamily: '"DM Sans Variable", sans-serif' }}
    >
      <aside className="fixed inset-y-0 left-0 hidden w-[248px] overflow-auto lg:block">
        <CandidateSidebar close={close} />
      </aside>
      <dialog
        aria-label="Navigation"
        ref={drawer}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        className="m-0 h-dvh max-h-none w-[270px] max-w-[90vw] bg-[#18213c] backdrop:bg-slate-950/40"
      >
        <button
          aria-label="Close navigation"
          className="absolute top-5 right-4 text-white"
          onClick={close}
        >
          <X />
        </button>
        <CandidateSidebar close={close} />
      </dialog>
      <CandidateHeader fullName={user.name} onMenu={() => drawer.current?.showModal()} />
      <Outlet />
    </div>
  );
}
