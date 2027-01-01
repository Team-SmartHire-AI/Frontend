import type { AdminCompanyStats } from '../../types/adminCompanies.types';

interface CompanyStatsBarProps {
    stats: AdminCompanyStats;
}

const pad = (n: number) => String(n).padStart(2, '0');

const ITEMS = [
    { key: 'verified', label: 'Verified', color: 'text-[#15895f]' },
    { key: 'pending', label: 'Pending', color: 'text-[#b7791f]' },
    { key: 'rejected', label: 'Rejected', color: 'text-[#d64558]' },
    { key: 'flagged', label: 'Flagged', color: 'text-[#d64558]' },
] as const;

export const CompanyStatsBar = ({ stats }: CompanyStatsBarProps) => (
    <div className="grid grid-cols-2 gap-6 rounded-2xl bg-[#ffffff] px-6 py-5 shadow-sm md:grid-cols-4">
        {ITEMS.map((item) => (
            <div key={item.key}>
                <p className="text-2xl font-bold tracking-tight text-[#101b35]">
                    {item.key === 'verified' ? stats.verified.toLocaleString() : pad(stats[item.key])}
                </p>
                <p className={`mt-0.5 text-[11px] font-medium ${item.color}`}>{item.label}</p>
            </div>
        ))}
    </div>
);