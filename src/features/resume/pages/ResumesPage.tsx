import { Alert, AlertModal, Button } from '../../../components/ui';
import { ResumeCard } from '../components/ResumeCard';
import { ResumeUploadModal } from '../components/ResumeUploadModal';
import {
  formatAcceptedFormats,
  formatMaxSizeLabel,
} from '../constants/resume.constants';
import { useResumes } from '../hooks/useResumes';

/**
 * Main body content for the Candidate Resume Management page.
 * Decoupled from sidebar/navbar so it can drop directly into the shared candidate layout later.
 */
export const ResumesPage = () => {
  const {
    resumes,
    rules,
    totalCount,
    maxResumesPerUser,
    remainingSlots,
    isLimitReached,
    sortOrder,
    fetchStatus,
    loading,
    uploading,
    replacingId,
    activatingId,
    deletingId,
    downloadingId,
    isAnyDownloading,
    isMutating,
    error,
    successMessage,
    uploadModalOpen,
    modalError,
    replaceTarget,
    deleteTarget,
    retryFetch,
    toggleSortOrder,
    openUploadModal,
    openReplaceModal,
    closeUploadModal,
    submitFile,
    handleSetPrimary,
    handleViewResume,
    requestDelete,
    cancelDelete,
    confirmDelete,
    clearError,
    clearSuccess,
  } = useResumes();

  const formatsLabel = formatAcceptedFormats(rules.acceptedFormats);
  const maxSizeLabel = formatMaxSizeLabel(rules.maxSizeBytes);
  const isSubmittingModal = uploading || Boolean(replacingId);
  const hasInitialFetchFailed =
    fetchStatus === 'failed' && resumes.length === 0;
  const isAddDisabled =
    isLimitReached || loading || isMutating || fetchStatus !== 'success';

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-xl font-bold tracking-tight text-[#101b35] sm:text-2xl">
            Manage resumes
          </h2>
          <p className="mt-1 text-sm text-[#64748b]">
            Upload, organize, and update the resumes recruiters can view.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 sm:shrink-0 sm:justify-end">
          {!hasInitialFetchFailed && (
            <span
              className={`inline-flex items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                isLimitReached
                  ? 'bg-[#fef3c7] text-[#b45309]'
                  : 'bg-[#e6f9f0] text-[#0d8a53]'
              }`}
            >
              {totalCount} of {maxResumesPerUser} used
            </span>
          )}

          <Button
            type="button"
            variant="purple"
            size="md"
            disabled={isAddDisabled}
            onClick={openUploadModal}
            className="whitespace-nowrap"
          >
            + Add resume
          </Button>
        </div>
      </div>

      {/* Info banner with accepted formats & size limit */}
      <section className="rounded-2xl border border-[#e6eaf3] bg-white px-4 py-3.5 sm:px-6 sm:py-4">
        <h3 className="text-sm font-semibold text-[#101b35]">
          Keep your profile up to date
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-[#64748b]">
          You can store up to {maxResumesPerUser} resumes. Choose the most
          relevant version when applying for a role. Accepted formats:{' '}
          <span className="font-semibold text-[#475569]">{formatsLabel}</span> ·
          Maximum file size{' '}
          <span className="font-semibold text-[#475569]">{maxSizeLabel}</span>.
        </p>
      </section>

      {error && !uploadModalOpen && !hasInitialFetchFailed && (
        <Alert
          type="error"
          title="Resume action failed"
          description={error}
          dismissible
          onClose={clearError}
        />
      )}

      {successMessage && (
        <Alert
          type="success"
          title="Success"
          description={successMessage}
          dismissible
          onClose={clearSuccess}
        />
      )}

      {/* Uploaded resumes list */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#101b35]">
            Uploaded resumes
          </h3>

          <button
            type="button"
            onClick={toggleSortOrder}
            className="cursor-pointer whitespace-nowrap text-xs font-medium text-[#64748b] transition-colors hover:text-[#101b35]"
          >
            {sortOrder === 'newest'
              ? 'Recently uploaded ↓'
              : 'Oldest uploaded ↑'}
          </button>
        </div>

        {loading || fetchStatus === 'idle' ? (
          <div
            role="status"
            className="rounded-2xl border border-[#e6eaf3] bg-white p-6 text-center text-sm text-[#64748b] sm:p-8"
          >
            Loading your resumes…
          </div>
        ) : hasInitialFetchFailed ? (
          <div
            role="alert"
            className="rounded-2xl border border-[#fecaca] bg-[#fef2f2] p-6 text-center sm:p-8"
          >
            <p className="text-sm font-semibold text-[#991b1b]">
              Unable to load your resumes
            </p>
            <p className="mt-1 text-xs text-[#b91c1c]">
              {error ?? 'Please check your connection and try again.'}
            </p>
            <div className="mt-4 flex justify-center">
              <Button
                type="button"
                variant="neutral"
                size="md"
                onClick={retryFetch}
              >
                Retry
              </Button>
            </div>
          </div>
        ) : fetchStatus === 'success' && resumes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#dce1eb] bg-white p-6 text-center sm:p-8">
            <p className="text-sm font-semibold text-[#101b35]">
              No resumes uploaded yet
            </p>
            <p className="mt-1 text-xs text-[#64748b]">
              Upload a {formatsLabel} file (max {maxSizeLabel}) to start
              applying for roles.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <Button
                type="button"
                variant="purple"
                size="md"
                disabled={isAddDisabled}
                onClick={openUploadModal}
              >
                + Add resume
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {resumes.map((resume) => (
              <ResumeCard
                key={resume.id}
                resume={resume}
                isReplacing={replacingId === resume.id}
                isActivating={activatingId === resume.id}
                isDeleting={deletingId === resume.id}
                isDownloading={downloadingId === resume.id}
                isAnyDownloading={isAnyDownloading}
                isMutating={isMutating}
                onSetPrimary={handleSetPrimary}
                onView={(item) => {
                  void handleViewResume(item);
                }}
                onReplace={openReplaceModal}
                onDelete={requestDelete}
              />
            ))}
          </div>
        )}
      </section>

      {/* Remaining slots / footer banner */}
      {hasInitialFetchFailed ? null : isLimitReached ? (
        <section className="rounded-2xl border border-[#fde68a] bg-[#fffbeb] px-4 py-3.5 sm:px-6 sm:py-4">
          <p className="text-sm font-semibold text-[#92400e]">
            Resume limit reached ({totalCount} of {maxResumesPerUser} used)
          </p>
          <p className="mt-0.5 text-xs text-[#b45309]">
            Replace or delete an existing resume to upload a new version.
          </p>
        </section>
      ) : (
        <button
          type="button"
          disabled={isAddDisabled}
          onClick={openUploadModal}
          className="w-full cursor-pointer rounded-2xl border border-[#eef0f6] bg-[#fafbfe] px-4 py-3.5 text-left transition-colors hover:border-[#d5dcf0] hover:bg-white disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-[#eef0f6] disabled:hover:bg-[#fafbfe] sm:px-6 sm:py-4"
        >
          <p className="text-sm font-semibold text-[#101b35]">
            You can add {remainingSlots} more{' '}
            {remainingSlots === 1 ? 'resume' : 'resumes'}
          </p>
          <p className="mt-0.5 text-xs text-[#64748b]">
            {formatsLabel} · Maximum file size {maxSizeLabel}
          </p>
        </button>
      )}

      <ResumeUploadModal
        isOpen={uploadModalOpen}
        rules={rules}
        replaceTarget={replaceTarget}
        submitting={isSubmittingModal}
        error={modalError}
        onClose={closeUploadModal}
        onSubmitFile={submitFile}
      />

      <AlertModal
        isOpen={Boolean(deleteTarget)}
        title="Delete resume?"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.fileName}"? This action cannot be undone.`
            : undefined
        }
        confirmText="Delete"
        cancelText="Cancel"
        confirmVariant="red"
        loading={Boolean(deleteTarget && deletingId === deleteTarget.id)}
        onCancel={cancelDelete}
        onConfirm={() => {
          void confirmDelete();
        }}
      />
    </div>
  );
};
