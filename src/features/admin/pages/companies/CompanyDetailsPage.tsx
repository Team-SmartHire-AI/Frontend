import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert, Button } from '../../../../components/ui';
import { ROUTES } from '../../../../router/routes';
import { isAccessDenied } from '../../../../services/api/refresh';
import { useAppDispatch, useAppSelector } from '../../../../store/hooks';
import { logout } from '../../../auth/store/authSlice';
import { useAdminPageHeader } from '../../hooks/useAdminPageHeader';
import { adminCompaniesService } from '../../services/adminCompanies.service';
import {
    removeAdminCompany,
    upsertAdminCompany,
} from '../../store/adminCompaniesSlice';
import { extractAdminErrorMessage } from '../../store/adminError';
import type { AdminCompany } from '../../types/adminCompanies.types';
import { ConfirmDialog } from './ConfirmDialog';
import {
    buildCompanyJobsPath,
    SUBSCRIPTION_STYLES,
} from './companyDetails.data';
import {
    formatCompanyDate,
    getCompanyTint,
    STATUS_STYLES,
} from './companyVerification.data';

type PendingAction = 'block' | 'delete' | null;

const Card = ({
    title,
    children,
    action,
}: {
    title: string;
    children: React.ReactNode;
    action?: React.ReactNode;
}) => (
    <section className="rounded-2xl bg-[#ffffff] p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-[#101b35]">{title}</h3>
            {action}
        </div>
        {children}
    </section>
);

const Field = ({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) => (
    <div>
        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748b]">
            {label}
        </p>
        <div className="mt-1 break-words text-sm text-[#101b35]">{children}</div>
    </div>
);

function isNotFoundError(error: unknown): boolean {
    return (
        typeof error === 'object' &&
        error !== null &&
        'status' in error &&
        (error as { status?: unknown }).status === 404
    );
}

export const CompanyDetailsPage = () => {
    const { companyId } = useParams<{ companyId: string }>();
    const navigate = useNavigate();
    const dispatch = useAppDispatch();

    const cachedCompany = useAppSelector((state) =>
        companyId
            ? (state.adminCompanies.companies.find((c) => c.id === companyId) ??
              null)
            : null,
    );

    const [fetchedCompany, setFetchedCompany] = useState<AdminCompany | null>(
        null,
    );
    const [loading, setLoading] = useState<boolean>(
        Boolean(companyId && !cachedCompany),
    );
    const [notFound, setNotFound] = useState<boolean>(!companyId);
    const [fetchError, setFetchError] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [actionLoading, setActionLoading] = useState<boolean>(false);
    const [pendingAction, setPendingAction] = useState<PendingAction>(null);
    const [attempt, setAttempt] = useState<number>(0);

    const company =
        fetchedCompany && fetchedCompany.id === companyId
            ? fetchedCompany
            : cachedCompany;

    useEffect(() => {
        if (!companyId) {
            return undefined;
        }

        const controller = new AbortController();
        adminCompaniesService
            .getCompanyById(companyId, controller.signal)
            .then((response) => {
                if (controller.signal.aborted) return;
                const found = response.data.company;
                setFetchedCompany(found);
                setNotFound(false);
                setFetchError(null);
                setLoading(false);
                dispatch(upsertAdminCompany(found));
            })
            .catch((error: unknown) => {
                if (controller.signal.aborted) return;
                if (isAccessDenied(error)) {
                    dispatch(logout());
                    return;
                }
                if (isNotFoundError(error)) {
                    setFetchedCompany(null);
                    setNotFound(true);
                    setFetchError(null);
                    setLoading(false);
                    return;
                }
                setFetchError(
                    extractAdminErrorMessage(
                        error,
                        'Unable to load company details. Check your connection and try again.',
                    ),
                );
                setLoading(false);
            });

        return () => controller.abort();
    }, [companyId, dispatch, attempt]);

    const retryFetch = useCallback(() => {
        setFetchError(null);
        setLoading(true);
        setAttempt((prev) => prev + 1);
    }, []);

    useAdminPageHeader({
        title: 'Company details',
        subtitle: company
            ? `Manage ${company.name}'s profile, team, subscription, and job listings.`
            : notFound
              ? 'Company not found.'
              : 'Loading organization details.',
    });

    if (loading && !company) {
        return (
            <div className="space-y-4">
                <Link
                    to={ROUTES.ADMIN_COMPANIES}
                    className="inline-flex text-xs font-semibold text-[#5b4bd6] hover:underline"
                >
                    ← Back to companies
                </Link>
                <div
                    role="status"
                    className="rounded-2xl bg-[#ffffff] px-6 py-12 text-center text-sm text-[#64748b] shadow-sm"
                >
                    Loading company details…
                </div>
            </div>
        );
    }

    if (fetchError && !company) {
        return (
            <div className="space-y-4">
                <Link
                    to={ROUTES.ADMIN_COMPANIES}
                    className="inline-flex text-xs font-semibold text-[#5b4bd6] hover:underline"
                >
                    ← Back to companies
                </Link>
                <div className="rounded-2xl border border-[#e6eaf3] bg-[#ffffff] p-8 shadow-sm">
                    <p role="alert" className="text-sm font-medium text-[#101b35]">
                        {fetchError}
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
            </div>
        );
    }

    if (notFound || !company) {
        return (
            <div className="space-y-4">
                <Link
                    to={ROUTES.ADMIN_COMPANIES}
                    className="text-xs font-semibold text-[#5b4bd6] hover:underline"
                >
                    ← Back to companies
                </Link>
                <div className="rounded-2xl bg-[#ffffff] px-6 py-12 text-center shadow-sm">
                    <p className="text-sm font-semibold text-[#101b35]">
                        Company not found
                    </p>
                    <p className="mt-1 text-xs text-[#64748b]">
                        It may have been deleted or the link is incorrect.
                    </p>
                </div>
            </div>
        );
    }

    const status = STATUS_STYLES[company.status];
    const subscriptionStatus = SUBSCRIPTION_STYLES.none;
    const isBlocked =
        company.accountStatus === 'SUSPENDED' ||
        company.organizationStatus === 'SUSPENDED';
    const rawWebsite = company.website?.trim() || '';
    const websiteUrl = rawWebsite
        ? /^https?:\/\//i.test(rawWebsite)
            ? rawWebsite
            : `https://${rawWebsite}`
        : null;
    const websiteLabel = rawWebsite
        ? rawWebsite.replace(/^https?:\/\//i, '')
        : '—';

    const handleConfirm = async () => {
        if (!pendingAction) return;
        setActionLoading(true);
        setActionError(null);

        try {
            if (pendingAction === 'block') {
                const response = await adminCompaniesService.updateCompanyStatus(
                    company.id,
                    !isBlocked,
                );
                const updated = response.data.company;
                setFetchedCompany(updated);
                dispatch(upsertAdminCompany(updated));
            } else if (pendingAction === 'delete') {
                await adminCompaniesService.deleteCompany(company.id);
                dispatch(removeAdminCompany(company.id));
                navigate(ROUTES.ADMIN_COMPANIES, { replace: true });
                return;
            }
            setPendingAction(null);
        } catch (error) {
            if (isAccessDenied(error)) {
                dispatch(logout());
                return;
            }
            setActionError(
                extractAdminErrorMessage(
                    error,
                    pendingAction === 'delete'
                        ? 'Failed to delete company. Please try again.'
                        : 'Failed to update company status. Please try again.',
                ),
            );
            setPendingAction(null);
        } finally {
            setActionLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <Link
                to={ROUTES.ADMIN_COMPANIES}
                className="inline-flex text-xs font-semibold text-[#5b4bd6] hover:underline"
            >
                ← Back to companies
            </Link>

            {actionError && (
                <Alert
                    type="error"
                    title="Action failed"
                    description={actionError}
                    dismissible
                    onClose={() => setActionError(null)}
                />
            )}

            {/* Header */}
            <section className="flex flex-col gap-5 rounded-2xl bg-[#ffffff] p-6 shadow-sm lg:flex-row lg:items-center lg:justify-between">
                <div className="flex min-w-0 items-center gap-4">
                    <span
                        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-[#101b35]"
                        style={{ backgroundColor: getCompanyTint(company.name) }}
                        aria-hidden="true"
                    >
                        {company.name.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="truncate text-xl font-bold text-[#101b35]">
                                {company.name}
                            </h2>
                            <span
                                className={`inline-flex rounded-full px-3 py-1 text-[11px] font-medium ${status.className}`}
                            >
                                {status.label}
                            </span>
                            {isBlocked && (
                                <span className="inline-flex rounded-full bg-[#fde8ec] px-3 py-1 text-[11px] font-medium text-[#d64558]">
                                    Blocked
                                </span>
                            )}
                        </div>
                        <p className="mt-1 truncate text-xs text-[#64748b]">
                            {company.email}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap gap-2">
                    <a
                        href={`mailto:${company.email}`}
                        className="cursor-pointer rounded-lg border border-[#dce1eb] bg-[#ffffff] px-4 py-2 text-xs font-semibold text-[#101b35] hover:bg-[#f3f5fa]"
                    >
                        Contact
                    </a>
                    <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => setPendingAction('block')}
                        className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold disabled:opacity-50 ${
                            isBlocked
                                ? 'bg-[#e3f8f1] text-[#15895f] hover:bg-[#d2f1e6]'
                                : 'bg-[#fff4dc] text-[#b7791f] hover:bg-[#ffecc2]'
                        }`}
                    >
                        {isBlocked ? 'Unblock' : 'Block'}
                    </button>
                    <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => setPendingAction('delete')}
                        className="cursor-pointer rounded-lg bg-[#fde8ec] px-4 py-2 text-xs font-semibold text-[#d64558] hover:bg-[#fbd6dd] disabled:opacity-50"
                    >
                        Delete
                    </button>
                </div>
            </section>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Left column */}
                <div className="space-y-6 lg:col-span-2">
                    <Card title="About the company">
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                            <Field label="Email">{company.email}</Field>
                            <Field label="Website">
                                {websiteUrl ? (
                                    <a
                                        href={websiteUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-[#5b4bd6] hover:underline"
                                    >
                                        {websiteLabel}
                                    </a>
                                ) : (
                                    '—'
                                )}
                            </Field>
                            <Field label="Owner">
                                {company.owner
                                    ? `${company.owner.name} (${company.owner.email})`
                                    : '—'}
                            </Field>
                            <Field label="Registered on">
                                {formatCompanyDate(company.createdAt)}
                            </Field>
                            <Field label="Organization status">
                                {company.organizationStatus ?? company.accountStatus}
                            </Field>
                            <Field label="Account status">
                                {company.accountStatus}
                            </Field>
                        </div>
                        <div className="mt-5">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748b]">
                                Description
                            </p>
                            <p
                                className={`mt-1 text-sm leading-relaxed ${
                                    company.description
                                        ? 'text-[#334155]'
                                        : 'text-[#64748b]'
                                }`}
                            >
                                {company.description?.trim() ||
                                    'No company description provided yet.'}
                            </p>
                        </div>
                    </Card>

                    <TeamCard />
                </div>

                {/* Right column */}
                <div className="space-y-6">
                    <Card
                        title="Subscription"
                        action={
                            <span
                                className={`inline-flex rounded-full px-3 py-1 text-[11px] font-medium ${subscriptionStatus.className}`}
                            >
                                {subscriptionStatus.label}
                            </span>
                        }
                    >
                        <div className="space-y-3">
                            <div>
                                <p className="text-base font-bold text-[#101b35]">
                                    No active plan
                                </p>
                                <p className="text-xs text-[#64748b]">
                                    Billing details will appear here once subscription management is connected.
                                </p>
                            </div>
                        </div>
                    </Card>

                    <Card title="Job listings">
                        <div className="flex items-end justify-between gap-4">
                            <div>
                                <p className="text-3xl font-bold tracking-tight text-[#101b35]">
                                    0
                                </p>
                                <p className="mt-0.5 text-[11px] text-[#64748b]">
                                    Jobs listed
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() =>
                                    navigate(buildCompanyJobsPath(company.id))
                                }
                                className="cursor-pointer rounded-lg bg-[#5b4bd6] px-4 py-2 text-xs font-semibold text-[#ffffff] hover:bg-[#4c3dc0]"
                            >
                                View list →
                            </button>
                        </div>
                    </Card>
                </div>
            </div>

            <ConfirmDialog
                open={pendingAction === 'block'}
                title={
                    isBlocked
                        ? 'Unblock this company?'
                        : 'Block this company?'
                }
                message={
                    isBlocked
                        ? `${company.name} will regain access to SmartHire and its team members can sign in again.`
                        : `${company.name} and its team members will lose access to SmartHire. Their active sessions will be revoked.`
                }
                confirmLabel={isBlocked ? 'Unblock' : 'Block company'}
                tone={isBlocked ? 'default' : 'danger'}
                loading={actionLoading}
                onConfirm={() => {
                    void handleConfirm();
                }}
                onCancel={() => {
                    if (!actionLoading) setPendingAction(null);
                }}
            />

            <ConfirmDialog
                open={pendingAction === 'delete'}
                title="Delete this company?"
                message={`This permanently removes ${company.name} from SmartHire. This action cannot be undone.`}
                confirmLabel="Delete company"
                tone="danger"
                loading={actionLoading}
                onConfirm={() => {
                    void handleConfirm();
                }}
                onCancel={() => {
                    if (!actionLoading) setPendingAction(null);
                }}
            />
        </div>
    );
};

const TeamCard = () => (
    <section className="rounded-2xl bg-[#ffffff] p-6 shadow-sm">
        <div className="mb-4">
            <h3 className="text-sm font-bold text-[#101b35]">
                Invited employees
            </h3>
            <p className="mt-0.5 text-[11px] text-[#64748b]">
                0 members with role-based permissions
            </p>
        </div>

        <div className="rounded-xl border border-[#e6eaf3] px-4 py-6 text-center text-xs text-[#64748b]">
            No invited employees yet.
        </div>
    </section>
);

export default CompanyDetailsPage;
