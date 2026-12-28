import { NavLink } from 'react-router-dom';
import { ROUTES } from '../../router/routes';

interface AdminSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SidebarItem {
  label: string;
  to?: string;
}

const PLATFORM_ITEMS: readonly SidebarItem[] = [
  { label: 'Overview', to: ROUTES.ADMIN_DASHBOARD },
  { label: 'Users' },
  { label: 'Companies' },
  { label: 'Job moderation' },
  { label: 'Fraud & Risk' },
  { label: 'Reports' },
  { label: 'Billing' },
  { label: 'Analytics' },
  { label: 'Audit logs' },
  { label: 'Profile', to: ROUTES.ADMIN_PROFILE },
  { label: 'Notifications' },
];

const TOOL_ITEMS: readonly SidebarItem[] = [{ label: 'Help & support' }];

export const AdminSidebar = ({ isOpen, onClose }: AdminSidebarProps) => {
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
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col justify-between bg-[#101b35] px-4 py-6 text-[#ffffff] transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="px-2">
            <div className="text-2xl font-bold tracking-tight text-[#ffffff]">
              smartHire
            </div>
            <span className="mt-2.5 inline-flex items-center rounded-full bg-[#1e2c4d] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#c7d2fe]">
              SUPER ADMIN
            </span>
          </div>

          <div className="mt-7">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-[#6e7d9b]">
              PLATFORM CONTROL
            </p>
            <nav className="mt-2.5 space-y-1" aria-label="Admin navigation">
              {PLATFORM_ITEMS.map((item) =>
                item.to ? (
                  <NavLink
                    key={item.label}
                    to={item.to}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                        isActive
                          ? 'border border-[#2e406b] bg-[#1b2b4e] text-[#ffffff]'
                          : 'text-[#9aa7c2] hover:bg-[#172544] hover:text-[#ffffff]'
                      }`
                    }
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
                    <span>{item.label}</span>
                  </NavLink>
                ) : (
                  <span
                    key={item.label}
                    className="flex cursor-default items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-[#7b89a6]"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-current opacity-50" />
                    <span>{item.label}</span>
                  </span>
                ),
              )}
            </nav>
          </div>

          <div className="mt-6 border-t border-[#1e2c4d] pt-5">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-[#6e7d9b]">
              ADMIN TOOLS
            </p>
            <div className="mt-2 space-y-1">
              {TOOL_ITEMS.map((item) => (
                <span
                  key={item.label}
                  className="flex cursor-default items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-[#7b89a6]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-current opacity-50" />
                  <span>{item.label}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-xl bg-[#162445] p-4">
          <p className="text-xs font-semibold text-[#ffffff]">
            Platform oversight
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-[#9aa7c2]">
            Review activity and keep the marketplace safe.
          </p>
        </div>
      </aside>
    </>
  );
};
