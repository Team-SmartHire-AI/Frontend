import { useMemo, useState } from 'react';
import { Briefcase, Plus, RotateCcw, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  AlertModal,
  Button,
  Dropdown,
  Input,
  Table,
  type DropdownOption,
  type TableColumn,
} from '../../../components/ui';
import { ROUTES } from '../../../router/routes';
import { JobPagination } from '../components/JobPagination';
import { JobStatusBadge } from '../components/JobStatusBadge';
import { useRecruiterJobs } from '../hooks/useRecruiterJobs';
import type { JobApiClient } from '../services/job.service';
import type {
  JobLifecycleAction,
  JobStatus,
  JobSummary,
} from '../types/job.types';

const STATUS_OPTIONS: DropdownOption[] = [
  { label: 'All statuses', value: 'ALL' },
  { label: 'Draft', value: 'DRAFT' },
  { label: 'Published', value: 'PUBLISHED' },
  { label: 'Unpublished', value: 'UNPUBLISHED' },
  { label: 'Closed', value: 'CLOSED' },
];

interface PendingConfirmation {
  job: JobSummary;
  action: Exclude<JobLifecycleAction, 'publish'>;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function getJobTitleLabel(job: JobSummary): string {
  const trimmed = job.title?.trim();
  return trimmed ? trimmed : 'Untitled draft';
}

interface RecruiterJobsPageProps {
  client?: JobApiClient;
}

export const RecruiterJobsPage = ({ client }: RecruiterJobsPageProps) => {
  const navigate = useNavigate();
  const {
    jobs,
    pagination,
    statusFilter,
    searchInput,
    hasActiveFilters,
    loading,
    error,
    actionError,
    actionErrorDetails,
    successMessage,
    pendingActionJobId,
    setSearchInput,
    setStatusFilter,
    setPage,
    clearFilters,
    retry,
    clearFeedback,
    runLifecycleAction,
  } = useRecruiterJobs({ client });

  const [pendingConfirm, setPendingConfirm] =
    useState<PendingConfirmation | null>(null);

  const handleConfirmAction = async () => {
    if (!pendingConfirm) return;
    const { job, action } = pendingConfirm;
    await runLifecycleAction(job.id, action);
    setPendingConfirm(null);
  };

  const columns = useMemo<TableColumn<JobSummary>[]>(
    () => [
      {
        key: 'title',
        header: 'Job title',
        render: (job) => (
          <div className="min-w-[180px]">
            <p className="font-semibold text-[#101b35]">
              {getJobTitleLabel(job)}
            </p>
            <p className="mt-0.5 text-xs text-[#64748b]">
              Created {formatDate(job.createdAt)}
            </p>
          </div>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        render: (job) => <JobStatusBadge status={job.status} />,
      },
      {
        key: 'updatedAt',
        header: 'Last updated',
        render: (job) => (
          <span className="text-xs text-[#475569]">
            {formatDate(job.updatedAt)}
          </span>
        ),
      },
      {
        key: 'actions',
        header: 'Actions',
        align: 'right',
        render: (job) => {
          const isRowBusy = pendingActionJobId === job.id;
          return (
            <div
              className="flex flex-wrap items-center justify-end gap-1.5"
              onClick={(event) => event.stopPropagation()}
            >
              <Button
                type="button"
                variant="neutral"
                size="sm"
                onClick={() => navigate(`/organization/jobs/${job.id}`)}
              >
                {job.status === 'CLOSED' ? 'View' : 'Edit'}
              </Button>

              {(job.status === 'DRAFT' || job.status === 'UNPUBLISHED') && (
                <Button
                  type="button"
                  variant="purple"
                  size="sm"
                  loading={isRowBusy}
                  disabled={Boolean(pendingActionJobId) && !isRowBusy}
                  onClick={() => void runLifecycleAction(job.id, 'publish')}
                >
                  {job.status === 'UNPUBLISHED' ? 'Republish' : 'Publish'}
                </Button>
              )}

              {job.status === 'PUBLISHED' && (
                <Button
                  type="button"
                  variant="tealOutline"
                  size="sm"
                  disabled={Boolean(pendingActionJobId)}
                  onClick={() =>
                    setPendingConfirm({ job, action: 'unpublish' })
                  }
                >
                  Unpublish
                </Button>
              )}

              {(job.status === 'PUBLISHED' ||
                job.status === 'UNPUBLISHED') && (
                <Button
                  type="button"
                  variant="red"
                  size="sm"
                  disabled={Boolean(pendingActionJobId)}
                  onClick={() => setPendingConfirm({ job, action: 'close' })}
                >
                  Close
                </Button>
              )}
            </div>
          );
        },
      },
    ],
    [navigate, pendingActionJobId, runLifecycleAction],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#101b35]">
            Job postings
          </h1>
          <p className="mt-1 text-sm text-[#64748b]">
            Create drafts, manage structured requirements, and control which
            roles are published to candidates.
          </p>
        </div>

        <Button
          type="button"
          variant="purple"
          onClick={() => navigate(ROUTES.RECRUITER_JOB_NEW)}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Create job
        </Button>
      </div>

      {successMessage && (
        <Alert
          type="success"
          title={successMessage}
          dismissible
          onClose={clearFeedback}
        />
      )}

      {actionError && (
        <Alert
          type="error"
          title={actionError}
          description={
            actionErrorDetails.length > 0
              ? actionErrorDetails.join(' • ')
              : undefined
          }
          dismissible
          onClose={clearFeedback}
        />
      )}

      <div className="rounded-2xl border border-[#e5e9f2] bg-[#ffffff] p-4 shadow-sm sm:p-5">
        <div className="grid gap-3 md:grid-cols-[1fr_220px_auto] md:items-end">
          <Input
            label="Search by title"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search job postings..."
            leadingIcon={<Search className="h-4 w-4" aria-hidden="true" />}
            fullWidth
          />

          <Dropdown
            label="Status"
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(value) =>
              setStatusFilter((value as JobStatus | 'ALL') || 'ALL')
            }
            fullWidth
          />

          {hasActiveFilters && (
            <Button
              type="button"
              variant="neutral"
              onClick={clearFilters}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-[#fecdd3] bg-[#fff1f2] p-6 text-center">
          <Alert type="error" title="Unable to load job postings" description={error} />
          <div className="mt-4">
            <Button type="button" variant="darkBlue" onClick={retry}>
              Try again
            </Button>
          </div>
        </div>
      ) : !loading && jobs.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#cbd5e1] bg-[#ffffff] px-6 py-14 text-center shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#eef2ff] text-[#5b4bd6]">
            <Briefcase className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-[#101b35]">
            {hasActiveFilters ? 'No matching job postings' : 'No job postings yet'}
          </h2>
          <p className="mt-1 max-w-md text-sm text-[#64748b]">
            {hasActiveFilters
              ? 'No jobs match your current title search or status filter. Clear filters to view all postings.'
              : 'Start by creating a draft posting. You can save partial details and publish once requirements are complete.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {hasActiveFilters ? (
              <Button type="button" variant="neutral" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Button
                type="button"
                variant="purple"
                onClick={() => navigate(ROUTES.RECRUITER_JOB_NEW)}
              >
                Create your first job
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <Table
            columns={columns}
            data={jobs}
            loading={loading}
            rowKey={(job) => job.id}
            onRowClick={(job) => navigate(`/organization/jobs/${job.id}`)}
          />
          <JobPagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}

      <AlertModal
        isOpen={Boolean(pendingConfirm)}
        title={
          pendingConfirm?.action === 'close'
            ? 'Close this job posting?'
            : 'Unpublish this job posting?'
        }
        description={
          pendingConfirm?.action === 'close'
            ? `"${pendingConfirm ? getJobTitleLabel(pendingConfirm.job) : ''}" will be permanently closed. Candidates will no longer see or apply to it, and closed jobs cannot be edited or reopened. Existing applications are preserved.`
            : `"${pendingConfirm ? getJobTitleLabel(pendingConfirm.job) : ''}" will be removed from candidate discovery and stop accepting new applications. You can edit and republish it later.`
        }
        confirmText={
          pendingConfirm?.action === 'close' ? 'Close job' : 'Unpublish'
        }
        confirmVariant={pendingConfirm?.action === 'close' ? 'red' : 'purple'}
        loading={
          Boolean(pendingConfirm) &&
          pendingActionJobId === pendingConfirm?.job.id
        }
        onCancel={() => setPendingConfirm(null)}
        onConfirm={() => void handleConfirmAction()}
      />
    </div>
  );
};
