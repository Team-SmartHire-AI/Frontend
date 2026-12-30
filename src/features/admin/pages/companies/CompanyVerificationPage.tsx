import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { Button } from '../../../../components/ui';
import { useAdminCompanies } from '../../hooks/useAdminCompanies';
import {
    useAdminPageHeader,
    type AdminOutletContext,
} from '../../hooks/useAdminPageHeader';
import type {
    AdminCompanyStats,
    AdminCompanyTab,
} from '../../types/adminCompanies.types';
import { CompanyPagination } from './CompanyPagination';
import { CompanyStatsBar } from './CompanyStatsBar';
import { CompanyTable } from './CompanyTable';
import { buildCompanyDetailsPath } from './companyDetails.data';
import { COMPANIES_PAGE_SIZE } from './companyVerification.data';

const SEARCH_DEBOUNCE_MS = 250;

const TABS: {
    id: AdminCompanyTab;
    label: string;
    count: (s: AdminCompanyStats) => number;
}[] = [
    { id: 'all', label: 'All companies', count: (s) => s.total },
    { id: 'pending', label: 'Pending', count: (s) => s.pending },
    { id: 'verified', label: 'Verified', count: (s) => s.verified },
    { id: 'rejected', label: 'Rejected', count: (s) => s.rejected },
];

export const CompanyVerificationPage = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<AdminCompanyTab>('pending');
    const outletContext = useOutletContext<AdminOutletContext | null>();
    const rawSearch = (outletContext?.searchQuery ?? '').trim();
    const [debouncedSearch, setDebouncedSearch] = useState(rawSearch);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setDebouncedSearch(rawSearch);
        }, SEARCH_DEBOUNCE_MS);
        return () => window.clearTimeout(timer);
    }, [rawSearch]);

    const filterKey = `${activeTab}::${debouncedSearch}`;
    const [pageState, setPageState] = useState({ filterKey, page: 1 });
    const requestedPage = pageState.filterKey === filterKey ? pageState.page : 1;

    const { companies, stats, pagination, loading, unavailable, error, retryFetch } =
        useAdminCompanies({
            tab: activeTab,
            search: debouncedSearch || undefined,
            page: requestedPage,
            limit: COMPANIES_PAGE_SIZE,
        });

    const handlePageChange = (page: number) => {
        setPageState({ filterKey, page });
    };

    useAdminPageHeader({
        title: 'Company verification',
        subtitle: 'Review organization details and verify legitimate companies on SmartHire.',
        searchPlaceholder: 'Search platform...',
    });

    const handleReview = (companyId: string) => {
        navigate(buildCompanyDetailsPath(companyId));
    };

    const startItem =
        pagination.total === 0
            ? 0
            : (pagination.page - 1) * pagination.limit + 1;
    const endItem =
        pagination.total === 0
            ? 0
            : Math.min(
                  pagination.total,
                  (pagination.page - 1) * pagination.limit + companies.length,
              );

    if (unavailable) {
        return (
            <div className="rounded-2xl border border-[#e6eaf3] bg-[#ffffff] p-8">
                <p role="alert" className="text-sm font-medium text-[#101b35]">
                    {error ??
                        'Unable to load companies. Check your connection and try again.'}
                </p>
                <div className="mt-4">
                    <Button
                        type="button"
                        variant="purple"
                        size="md"
                        onClick={retryFetch}
                    >
                        Retry
                    </Button>
                </div>
            </div>
        );
    }

    if (loading && companies.length === 0) {
        return (
            <div
                role="status"
                className="rounded-2xl border border-[#e6eaf3] bg-[#ffffff] p-8 text-sm text-[#64748b]"
            >
                Loading companies…
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <section>
                <h2 className="text-xl font-bold text-[#101b35]">Company accounts</h2>
                <p className="mt-1 text-xs text-[#64748b]">
                    {stats.total.toLocaleString()} {stats.total === 1 ? 'company' : 'companies'} · {stats.pending} pending verification
                </p>
            </section>

            <CompanyStatsBar stats={stats} />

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
                                {tab.label} ({tab.count(stats).toLocaleString()})
                            </button>
                        );
                    })}
                </nav>
            </div>

            <div className={loading ? 'opacity-60 transition-opacity' : undefined}>
                <CompanyTable
                    companies={companies}
                    emptyMessage={
                        debouncedSearch
                            ? 'No companies match your search.'
                            : 'No companies in this view.'
                    }
                    onReview={handleReview}
                />
            </div>

            <CompanyPagination
                currentPage={pagination.page}
                totalPages={pagination.totalPages}
                totalItems={pagination.total}
                startItem={startItem}
                endItem={endItem}
                onPageChange={handlePageChange}
            />
        </div>
    );
};

export default CompanyVerificationPage;
