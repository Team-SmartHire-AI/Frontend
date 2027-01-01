import { useState } from 'react';
import { ArrowLeft, Lock } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert, AlertModal, Button } from '../../../components/ui';
import { ROUTES } from '../../../router/routes';
import { JobForm } from '../components/JobForm';
import { JobStatusBadge } from '../components/JobStatusBadge';
import { useJobEditor } from '../hooks/useJobEditor';
import type { JobApiClient } from '../services/job.service';
import type { JobLifecycleAction } from '../types/job.types';
import { JOB_FIELD_LABELS } from '../utils/jobValidation';

interface RecruiterJobEditorPageProps {
  client?: JobApiClient;
}

export const RecruiterJobEditorPage = ({
  client,
}: RecruiterJobEditorPageProps) => {
  const { jobId } = useParams<{ jobId: string }>();
  return <RecruiterJobEditorContent key={jobId ?? 'new'} jobId={jobId} client={client} />;
};

interface RecruiterJobEditorContentProps {
  jobId?: string;
  client?: JobApiClient;
}

const RecruiterJobEditorContent = ({
  jobId,
  client,
}: RecruiterJobEditorContentProps) => {
  const navigate = useNavigate();
  const [confirmAction, setConfirmAction] = useState<
    Exclude<JobLifecycleAction, 'publish'> | null
  >(null);

  const editor = useJobEditor({
    jobId,
    client,
    onCreated: (createdJob) => {
      navigate(`/organization/jobs/${createdJob.id}`, { replace: true });
    },
  });

  const handleLifecycleAction = (action: JobLifecycleAction) => {
    if (action === 'publish') {
      void editor.publish();
      return;
    }
    setConfirmAction(action);
  };

  const handleConfirm = async () => {
    if (!confirmAction) return;
    if (confirmAction === 'unpublish') {
      await editor.unpublish();
    } else {
      await editor.close();
    }
    setConfirmAction(null);
  };

  const fieldErrorSummary = Object.entries(editor.fieldErrors);

  if (editor.loading) {
    return (
      <div className="rounded-2xl border border-[#e5e9f2] bg-[#ffffff] p-10 text-center text-sm text-[#64748b] shadow-sm">
        Loading job posting...
      </div>
    );
  }

  if (editor.loadError) {
    return (
      <div className="space-y-4">
        <Link
          to={ROUTES.RECRUITER_JOBS}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5b4bd6] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to job postings
        </Link>
        <div className="rounded-2xl border border-[#fecdd3] bg-[#fff1f2] p-6 shadow-sm">
          <Alert
            type="error"
            title={
              editor.loadErrorStatus === 404
                ? 'Job posting not found'
                : 'Unable to load job posting'
            }
            description={editor.loadError}
          />
          <div className="mt-4 flex gap-2">
            <Button
              type="button"
              variant="neutral"
              onClick={() => navigate(ROUTES.RECRUITER_JOBS)}
            >
              Return to jobs
            </Button>
            {editor.loadErrorStatus !== 404 && (
              <Button type="button" variant="darkBlue" onClick={editor.reload}>
                Try again
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          to={ROUTES.RECRUITER_JOBS}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5b4bd6] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to job postings
        </Link>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-[#101b35]">
                {editor.isNew
                  ? 'Create job posting'
                  : editor.job?.title?.trim() || 'Untitled draft'}
              </h1>
              {editor.job && <JobStatusBadge status={editor.job.status} />}
            </div>
            <p className="mt-1 text-sm text-[#64748b]">
              {editor.isNew
                ? 'Save a draft anytime or complete all mandatory fields to publish immediately.'
                : `Last updated ${new Date(editor.job!.updatedAt).toLocaleString()}`}
            </p>
          </div>
        </div>
      </div>

      {editor.isClosed && (
        <Alert
          type="info"
          icon={<Lock className="h-5 w-5" aria-hidden="true" />}
          title="This job posting is closed"
          description="Closed jobs are read-only, hidden from candidates, and cannot be edited or reopened. Existing application history is preserved."
        />
      )}

      {editor.successMessage && (
        <Alert
          type="success"
          title={editor.successMessage}
          dismissible
          onClose={editor.clearMessages}
        />
      )}

      {editor.error && (
        <div className="space-y-2">
          <Alert
            type="error"
            title={editor.error}
            description={
              fieldErrorSummary.length > 0
                ? fieldErrorSummary
                    .map(
                      ([key, message]) =>
                        `${JOB_FIELD_LABELS[key as keyof typeof JOB_FIELD_LABELS] ?? key}: ${message}`,
                    )
                    .join(' • ')
                : undefined
            }
            dismissible
            onClose={editor.clearMessages}
          />
          {editor.errorStatus === 409 && (
            <Button type="button" variant="darkBlue" size="sm" onClick={editor.reload}>
              Reload latest version
            </Button>
          )}
        </div>
      )}

      <JobForm
        job={editor.job}
        values={editor.values}
        fieldErrors={editor.fieldErrors}
        saving={editor.saving}
        transitioning={editor.transitioning}
        isDirty={editor.isDirty}
        isClosed={editor.isClosed}
        onChange={editor.updateField}
        onClearFieldError={editor.clearFieldError}
        onSave={() => {
          void editor.save();
        }}
        onRequestLifecycleAction={handleLifecycleAction}
        onCancel={() => navigate(ROUTES.RECRUITER_JOBS)}
      />

      <AlertModal
        isOpen={Boolean(confirmAction)}
        title={
          confirmAction === 'close'
            ? 'Close this job posting?'
            : 'Unpublish this job posting?'
        }
        description={
          confirmAction === 'close'
            ? 'This permanently closes the job posting. Candidates will no longer be able to view or apply, and it cannot be edited or reopened. Existing application history is preserved.'
            : 'This removes the job from candidate discovery and pauses new applications. You can edit and republish it later.'
        }
        confirmText={confirmAction === 'close' ? 'Close job' : 'Unpublish'}
        confirmVariant={confirmAction === 'close' ? 'red' : 'purple'}
        loading={editor.transitioning}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => void handleConfirm()}
      />
    </div>
  );
};
