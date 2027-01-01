import { useCallback, useEffect, useMemo, useState } from 'react';
import { jobService, type JobApiClient } from '../services/job.service';
import type {
  Job,
  JobFieldErrorKey,
  JobFieldErrors,
  JobFormValues,
} from '../types/job.types';
import {
  buildCreateJobPayload,
  buildJobPatch,
  createEmptyJobFormValues,
  jobToFormValues,
  mapApiJobErrors,
  validateJobForm,
} from '../utils/jobValidation';

export interface UseJobEditorOptions {
  jobId?: string;
  client?: JobApiClient;
  onCreated?: (job: Job) => void;
}

export function useJobEditor({
  jobId,
  client = jobService,
  onCreated,
}: UseJobEditorOptions) {
  const isNew = !jobId;
  const [job, setJob] = useState<Job | null>(null);
  const [values, setValues] = useState<JobFormValues>(() =>
    createEmptyJobFormValues(),
  );
  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadErrorStatus, setLoadErrorStatus] = useState<number | undefined>();
  const [reloadToken, setReloadToken] = useState(0);

  const [saving, setSaving] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | undefined>();
  const [fieldErrors, setFieldErrors] = useState<JobFieldErrors>({});
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!jobId) return;

    const controller = new AbortController();
    let active = true;

    async function fetchJob(targetId: string) {
      setLoading(true);
      setLoadError(null);
      setLoadErrorStatus(undefined);
      try {
        const response = await client.getJobById(targetId, controller.signal);
        if (!active) return;
        setJob(response.data);
        setValues(jobToFormValues(response.data));
        setError(null);
        setErrorStatus(undefined);
        setFieldErrors({});
      } catch (err) {
        if (!active) return;
        const mapped = mapApiJobErrors(
          err,
          'Unable to load job details. Please try again.',
        );
        if (mapped.isCancelled) return;
        setLoadError(mapped.message);
        setLoadErrorStatus(mapped.status);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchJob(jobId);
    return () => {
      active = false;
      controller.abort();
    };
  }, [client, jobId, reloadToken]);

  const isDirty = useMemo(() => {
    if (!job) {
      const empty = createEmptyJobFormValues();
      return JSON.stringify(values) !== JSON.stringify(empty);
    }
    return Object.keys(buildJobPatch(job, values)).length > 0;
  }, [job, values]);

  const isClosed = job?.status === 'CLOSED';
  const isPublished = job?.status === 'PUBLISHED';

  const updateField = useCallback(
    <K extends keyof JobFormValues>(key: K, value: JobFormValues[K]) => {
      setValues((prev) => ({ ...prev, [key]: value }));
      setFieldErrors((prev) => {
        if (!prev[key]) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
      setSuccessMessage(null);
    },
    [],
  );

  const clearFieldError = useCallback((key: JobFieldErrorKey) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const clearMessages = useCallback(() => {
    setError(null);
    setErrorStatus(undefined);
    setSuccessMessage(null);
  }, []);

  const reload = useCallback(() => {
    setReloadToken((value) => value + 1);
  }, []);

  const handleApiError = useCallback((err: unknown, fallback: string) => {
    const mapped = mapApiJobErrors(err, fallback);
    if (mapped.isCancelled) return;
    setError(mapped.message);
    setErrorStatus(mapped.status);
    setFieldErrors(mapped.fieldErrors);
  }, []);

  const save = useCallback(async (): Promise<Job | null> => {
    if (isClosed) return null;

    setError(null);
    setErrorStatus(undefined);
    setSuccessMessage(null);

    const validationMode = isPublished ? 'publish' : 'draft';
    const localErrors = validateJobForm(values, validationMode);
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setError(
        isPublished
          ? 'Please fix the highlighted fields before saving changes to a published job.'
          : 'Please fix the highlighted fields before saving.',
      );
      return null;
    }

    setFieldErrors({});
    setSaving(true);

    try {
      if (!job) {
        const response = await client.createDraft(buildCreateJobPayload(values));
        setJob(response.data);
        setValues(jobToFormValues(response.data));
        setSuccessMessage(response.message);
        onCreated?.(response.data);
        return response.data;
      }

      const patch = buildJobPatch(job, values);
      if (Object.keys(patch).length === 0) {
        setSuccessMessage('No changes to save.');
        return job;
      }

      const response = await client.updateJob(job.id, patch);
      setJob(response.data);
      setValues(jobToFormValues(response.data));
      setSuccessMessage(response.message);
      return response.data;
    } catch (err) {
      handleApiError(err, 'Failed to save job posting.');
      return null;
    } finally {
      setSaving(false);
    }
  }, [client, handleApiError, isClosed, isPublished, job, onCreated, values]);

  const publish = useCallback(async (): Promise<Job | null> => {
    if (isClosed || isPublished) return null;

    setError(null);
    setErrorStatus(undefined);
    setSuccessMessage(null);

    const localErrors = validateJobForm(values, 'publish');
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setError(
        'Complete all required fields before publishing this job posting.',
      );
      return null;
    }

    setFieldErrors({});
    setTransitioning(true);

    try {
      let targetJob = job;
      if (!targetJob) {
        const created = await client.createDraft(buildCreateJobPayload(values));
        targetJob = created.data;
        setJob(targetJob);
      } else {
        const patch = buildJobPatch(targetJob, values);
        if (Object.keys(patch).length > 0) {
          const updated = await client.updateJob(targetJob.id, patch);
          targetJob = updated.data;
          setJob(targetJob);
        }
      }

      const published = await client.publishJob(targetJob.id);
      setJob(published.data);
      setValues(jobToFormValues(published.data));
      setSuccessMessage(published.message);
      if (!job) {
        onCreated?.(published.data);
      }
      return published.data;
    } catch (err) {
      handleApiError(err, 'Failed to publish job posting.');
      return null;
    } finally {
      setTransitioning(false);
    }
  }, [client, handleApiError, isClosed, isPublished, job, onCreated, values]);

  const unpublish = useCallback(async (): Promise<Job | null> => {
    if (!job || job.status !== 'PUBLISHED') return null;

    setError(null);
    setErrorStatus(undefined);
    setSuccessMessage(null);
    setTransitioning(true);

    try {
      const response = await client.unpublishJob(job.id);
      setJob(response.data);
      setValues(jobToFormValues(response.data));
      setSuccessMessage(response.message);
      return response.data;
    } catch (err) {
      handleApiError(err, 'Failed to unpublish job posting.');
      return null;
    } finally {
      setTransitioning(false);
    }
  }, [client, handleApiError, job]);

  const close = useCallback(async (): Promise<Job | null> => {
    if (!job || (job.status !== 'PUBLISHED' && job.status !== 'UNPUBLISHED')) {
      return null;
    }

    setError(null);
    setErrorStatus(undefined);
    setSuccessMessage(null);
    setTransitioning(true);

    try {
      const response = await client.closeJob(job.id);
      setJob(response.data);
      setValues(jobToFormValues(response.data));
      setSuccessMessage(response.message);
      return response.data;
    } catch (err) {
      handleApiError(err, 'Failed to close job posting.');
      return null;
    } finally {
      setTransitioning(false);
    }
  }, [client, handleApiError, job]);

  return {
    job,
    values,
    loading,
    loadError,
    loadErrorStatus,
    saving,
    transitioning,
    busy: saving || transitioning,
    error,
    errorStatus,
    fieldErrors,
    successMessage,
    isNew,
    isDirty,
    isClosed,
    isPublished,
    updateField,
    clearFieldError,
    clearMessages,
    reload,
    save,
    publish,
    unpublish,
    close,
  };
}
