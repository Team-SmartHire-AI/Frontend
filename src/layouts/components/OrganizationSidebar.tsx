import {
  BarChart3,
  Bell,
  Bot,
  Briefcase,
  CalendarClock,
  HelpCircle,
  LayoutGrid,
  ScanSearch,
  Settings,
  Sparkles,
  Users,
  Workflow,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { NavLink } from 'react-router-dom';

import { ROUTES } from '../../router/routes';

export interface OrganizationSidebarItem {
  label: string;
  to?: string;
  icon?: LucideIcon;
}

interface OrganizationSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  workspaceItems?: readonly OrganizationSidebarItem[];
}

const DEFAULT_WORKSPACE_ITEMS: readonly OrganizationSidebarItem[] = [
  { label: 'Overview', icon: LayoutGrid },
  { label: 'Jobs', to: ROUTES.RECRUITER_JOBS, icon: Briefcase },
  { label: 'Candidates', icon: Users },
  { label: 'AI Resume Screening', icon: ScanSearch },
  { label: 'Interviews', icon: CalendarClock },
  { label: 'Notifications', icon: Bell },
  { label: 'Analytics', icon: BarChart3 },
  { label: 'Company settings', icon: Settings },
];

const WORKSPACE_TOOL_ITEMS: readonly OrganizationSidebarItem[] = [
  { label: 'Help & support', icon: HelpCircle },
];

const AI_WORKFLOW_ITEMS: readonly OrganizationSidebarItem[] = [
  { label: 'AI Resume Screening', icon: Sparkles },
  { label: 'AI Recruitment Interview', icon: Bot },
  { label: 'Interview Coordination', icon: Workflow },
];

export const OrganizationSidebar = ({
  isOpen,
  onClose,
  workspaceItems = DEFAULT_WORKSPACE_ITEMS,
}: OrganizationSidebarProps) => {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#101b35]/50 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col justify-between overflow-y-auto bg-[#101b35] px-4 py-6 text-[#ffffff] transition-transform duration-200 lg:static lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div>
          <div className="px-2">
            <div className="text-2xl font-bold tracking-tight text-[#ffffff]">
              smartHire
            </div>
          </div>

          <div className="mt-7">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-[#6e7d9b]">
              HIRING WORKSPACE
            </p>
            <nav
              className="mt-2.5 space-y-1"
              aria-label="Organization navigation"
            >
              {workspaceItems.map((item) => {
                const Icon = item.icon ?? LayoutGrid;
                return item.to ? (
                  <NavLink
                    key={item.label}
                    to={item.to}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${isActive
                        ? 'border border-[#2e406b] bg-[#1b2b4e] text-[#ffffff]'
                        : 'text-[#9aa7c2] hover:bg-[#172544] hover:text-[#ffffff]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                ) : (
                  <span
                    key={item.label}
                    className="flex cursor-default items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-[#7b89a6]"
                  >
                    <Icon
                      className="h-4 w-4 shrink-0 opacity-80"
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </span>
                );
              })}
            </nav>
          </div>

          <div className="mt-6 border-t border-[#1e2c4d] pt-5">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-[#6e7d9b]">
              WORKSPACE TOOLS
            </p>
            <div className="mt-2 space-y-1">
              {WORKSPACE_TOOL_ITEMS.map((item) => {
                const Icon = item.icon ?? HelpCircle;
                return (
                  <span
                    key={item.label}
                    className="flex cursor-default items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-[#7b89a6]"
                  >
                    <Icon
                      className="h-4 w-4 shrink-0 opacity-80"
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </span>
                );
              })}
            </div>

            <p className="mt-4 px-3 text-[10px] font-semibold uppercase tracking-wider text-[#6e7d9b]">
              AI WORKFLOWS
            </p>
            <div className="mt-2 space-y-1">
              {AI_WORKFLOW_ITEMS.map((item) => {
                const Icon = item.icon ?? Sparkles;
                return (
                  <span
                    key={item.label}
                    className="flex cursor-default items-center gap-3 rounded-lg px-3 py-2 text-[11px] font-medium text-[#7b89a6]"
                  >
                    <Icon
                      className="h-3.5 w-3.5 shrink-0 opacity-80"
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-xl bg-[#162445] p-4">
          <p className="text-xs font-semibold text-[#ffffff]">
            Hire with confidence
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-[#9aa7c2]">
            Keep your job details and candidate feedback up to date.
          </p>
        </div>
      </aside>
    </>
  );
};
