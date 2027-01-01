import { useCallback, useEffect, useState } from 'react';
import { jobService, type JobApiClient } from '../services/job.service';
import type {
  JobLifecycleAction,
  JobPagination,
  JobStatus,
  JobSummary,
} from '../types/job.types';
import { JOB_FIELD_LABELS, mapApiJobErrors } from '../utils/jobValidation';

export interface UseRecruiterJobsOptions {
  client?: JobApiClient;
  limit?: number;
}

const DEFAULT_PAGINATION: JobPagination = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 0,
};

export function useRecruiterJobs({
  client = jobService,
  limit = 10,
}: UseRecruiterJobsOptions = {}) {
  const [jobs, setJobs] = useState<JobSummary[]>([]);
  const [pagination, setPagination] = useState<JobPagination>({
    ...DEFAULT_PAGINATION,
    limit,
  });
  const [statusFilter, setStatusFilter] = useState<JobStatus | 'ALL'>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionErrorDetails, setActionErrorDetails] = useState<string[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [pendingActionJobId, setPendingActionJobId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function fetchJobs() {
      setLoading(true);
      setError(null);
      try {
        const response = await client.listJobs(
          {
            page,
            limit,
            status: statusFilter === 'ALL' ? undefined : statusFilter,
            search: debouncedSearch || undefined,
          },
          controller.signal,
        );
        if (!active) return;
        setJobs(response.data.jobs);
        setPagination(response.data.pagination);
      } catch (err) {
        if (!active) return;
        const mapped = mapApiJobErrors(
          err,
          'Unable to load jobs. Check your connection and try again.',
        );
        if (mapped.isCancelled) return;
        setError(mapped.message);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchJobs();
    return () => {
      active = false;
      controller.abort();
    };
  }, [client, page, limit, statusFilter, debouncedSearch, reloadToken]);

  const handleStatusChange = useCallback((next: JobStatus | 'ALL') => {
    setStatusFilter(next);
    setPage(1);
    setActionError(null);
    setActionErrorDetails([]);
  }, []);

  const clearFilters = useCallback(() => {
    setStatusFilter('ALL');
    setSearchInput('');
    setDebouncedSearch('');
    setPage(1);
  }, []);

  const retry = useCallback(() => {
    setReloadToken((value) => value + 1);
  }, []);

  const clearFeedback = useCallback(() => {
    setActionError(null);
    setActionErrorDetails([]);
    setSuccessMessage(null);
  }, []);

  const runLifecycleAction = useCallback(
    async (jobId: string, action: JobLifecycleAction): Promise<boolean> => {
      setPendingActionJobId(jobId);
      setActionError(null);
      setActionErrorDetails([]);
      setSuccessMessage(null);

      try {
        const response =
          action === 'publish'
            ? await client.publishJob(jobId)
            : action === 'unpublish'
              ? await client.unpublishJob(jobId)
              : await client.closeJob(jobId);

        setSuccessMessage(response.message);
        setReloadToken((value) => value + 1);
        return true;
      } catch (err) {
        const mapped = mapApiJobErrors(err, `Failed to ${action} job.`);
        if (!mapped.isCancelled) {
          setActionError(mapped.message);
          const details = Object.entries(mapped.fieldErrors).map(
            ([field, msg]) =>
              `${JOB_FIELD_LABELS[field as keyof typeof JOB_FIELD_LABELS] ?? field}: ${msg}`,
          );
          setActionErrorDetails(details);
          if (mapped.status === 409) {
            setReloadToken((value) => value + 1);
          }
        }
        return false;
      } finally {
        setPendingActionJobId(null);
      }
    },
    [client],
  );

  return {
    jobs,
    pagination,
    statusFilter,
    searchInput,
    hasActiveFilters: statusFilter !== 'ALL' || Boolean(debouncedSearch),
    page,
    loading,
    error,
    actionError,
    actionErrorDetails,
    successMessage,
    pendingActionJobId,
    setSearchInput,
    setStatusFilter: handleStatusChange,
    setPage,
    clearFilters,
    retry,
    clearFeedback,
    runLifecycleAction,
  };
}
