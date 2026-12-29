import { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
    useAdminPageHeader,
    type AdminOutletContext,
} from '../../hooks/useAdminPageHeader';
import { CompanyStatsBar } from './CompanyStatsBar';
import { CompanyTable } from './CompanyTable';
import {
    COMPANY_APPLICATIONS,
    COMPANY_STATS,
    STATUS_STYLES,
    filterCompaniesByTab,
    type CompanyStats,
    type CompanyTab,
} from './companyVerification.data';

const TABS: { id: CompanyTab; label: string; count: (s: CompanyStats) => number }[] = [
    { id: 'all', label: 'All companies', count: (s) => s.total },
    { id: 'pending', label: 'Pending', count: (s) => s.pending },
    { id: 'verified', label: 'Verified', count: (s) => s.verified },
    { id: 'rejected', label: 'Rejected', count: (s) => s.rejected },
];

export const CompanyVerificationPage = () => {
    const [activeTab, setActiveTab] = useState<CompanyTab>('pending');
    const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null);
    const outletContext = useOutletContext<AdminOutletContext | null>();
    const searchQuery = outletContext?.searchQuery ?? '';

    useAdminPageHeader({
        title: 'Company verification',
        subtitle: 'Review organization details and verify legitimate companies on SmartHire.',
        searchPlaceholder: 'Search platform...',
    });

    const visibleCompanies = useMemo(
        () => filterCompaniesByTab(COMPANY_APPLICATIONS, activeTab, searchQuery),
        [activeTab, searchQuery],
    );

    const selectedCompany = useMemo(
        () => COMPANY_APPLICATIONS.find((company) => company.id === selectedCompanyId) ?? null,
        [selectedCompanyId],
    );

    const handleReview = (companyId: string) => {
        setSelectedCompanyId(companyId);
    };

    return (
        <div className="space-y-6">
            <section>
                <h2 className="text-xl font-bold text-[#101b35]">Company accounts</h2>
                <p className="mt-1 text-xs text-[#64748b]">
                    {COMPANY_STATS.total.toLocaleString()} companies · {COMPANY_STATS.pending} pending verification
                </p>
            </section>

            <CompanyStatsBar stats={COMPANY_STATS} />

            {selectedCompany && (
                <section
                    aria-label="Selected company summary"
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e6eaf3] bg-[#ffffff] p-5 shadow-sm sm:flex-row sm:items-center"
                >
                    <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                            <h3 className="text-sm font-bold text-[#101b35]">
                                {selectedCompany.name}
                            </h3>
                            <span
                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${STATUS_STYLES[selectedCompany.status].className}`}
                            >
                                {STATUS_STYLES[selectedCompany.status].label}
                            </span>
                        </div>
                        <p className="text-xs text-[#64748b]">
                            {selectedCompany.domain} · Submitted {selectedCompany.submittedOn} ·{' '}
                            {selectedCompany.documentCount} documents
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => setSelectedCompanyId(null)}
                        className="w-fit cursor-pointer rounded-lg border border-[#dce1eb] px-3 py-1.5 text-xs font-semibold text-[#101b35] transition-colors hover:bg-[#f3f5fa]"
                    >
                        Close
                    </button>
                </section>
            )}

            <div>
                <nav className="flex flex-wrap gap-8 border-b border-[#e6eaf3]" aria-label="Company status filter">
                    {TABS.map((tab) => {
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                aria-pressed={isActive}
                                className={`-mb-px cursor-pointer border-b-2 pb-3 text-xs font-medium transition-colors ${isActive
                                        ? 'border-[#5b4bd6] text-[#5b4bd6]'
                                        : 'border-transparent text-[#64748b] hover:text-[#101b35]'
                                    }`}
                            >
                                {tab.label} ({tab.count(COMPANY_STATS).toLocaleString()})
                            </button>
                        );
                    })}
                </nav>
            </div>

            <CompanyTable companies={visibleCompanies} onReview={handleReview} />
        </div>
    );
};

export default CompanyVerificationPage;