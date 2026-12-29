import {
    STATUS_STYLES,
    type CompanyApplication,
} from './companyVerification.data';

interface CompanyTableProps {
    companies: readonly CompanyApplication[];
    onReview: (companyId: string) => void;
}

const GRID_COLS =
    'grid grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.8fr)] items-center gap-4';

export const CompanyTable = ({ companies, onReview }: CompanyTableProps) => {
    return (
        <div className="overflow-x-auto">
            <div className="min-w-[720px] space-y-2">
                <div
                    className={`${GRID_COLS} px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#64748b]`}
                >
                    <span>Organization</span>
                    <span>Submitted</span>
                    <span>Documents</span>
                    <span>Status</span>
                    <span className="text-right">Action</span>
                </div>

                {companies.length === 0 && (
                    <div className="rounded-xl bg-[#ffffff] px-5 py-10 text-center text-sm text-[#64748b] shadow-sm">
                        No companies in this view.
                    </div>
                )}

                {companies.map((company) => {
                    const status = STATUS_STYLES[company.status];
                    const canReview = company.status === 'pending' || company.status === 'flagged';

                    return (
                        <div
                            key={company.id}
                            className={`${GRID_COLS} rounded-xl bg-[#ffffff] px-5 py-4 shadow-sm transition-shadow hover:shadow-md`}
                        >
                            <div className="flex min-w-0 items-center gap-3">
                                <span
                                    className="h-10 w-10 shrink-0 rounded-lg"
                                    style={{ backgroundColor: company.logoTint }}
                                    aria-hidden="true"
                                />
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-[#101b35]">{company.name}</p>
                                    <p className="truncate text-[11px] text-[#64748b]">{company.domain}</p>
                                </div>
                            </div>

                            <span className="text-xs text-[#64748b]">{company.submittedOn}</span>
                            <span className="text-xs text-[#64748b]">
                                {company.documentCount} documents
                            </span>

                            <span
                                className={`inline-flex w-fit items-center rounded-full px-3 py-1 text-[11px] font-medium ${status.className}`}
                            >
                                {status.label}
                            </span>

                            <div className="text-right">
                                {canReview ? (
                                    <button
                                        type="button"
                                        onClick={() => onReview(company.id)}
                                        className="cursor-pointer text-xs font-semibold text-[#5b4bd6] hover:underline"
                                    >
                                        Review →
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => onReview(company.id)}
                                        className="cursor-pointer text-xs font-semibold text-[#5b4bd6] hover:underline"
                                    >
                                        View
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};