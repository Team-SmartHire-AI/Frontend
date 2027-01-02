import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { validateResumeFile } from '../constants/resume.constants';
import {
  clearResumeError,
  clearResumeSuccess,
  setResumeError,
} from '../store/resumeSlice';
import {
  activateResumeThunk,
  deleteResumeThunk,
  downloadResumeThunk,
  fetchResumesThunk,
  replaceResumeThunk,
  uploadResumeThunk,
} from '../store/resumeThunk';
import type { ResumeItem, ResumeSortOrder } from '../types/resume.types';

export const useResumes = () => {
  const dispatch = useAppDispatch();
  const {
    resumes,
    currentResume,
    rules,
    totalCount,
    maxResumesPerUser,
    fetchStatus,
    loading,
    uploading,
    replacingId,
    activatingId,
    deletingId,
    downloadingId,
    error,
    successMessage,
  } = useAppSelector((state) => state.resume);

  const [sortOrder, setSortOrder] = useState<ResumeSortOrder>('newest');
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [replaceTarget, setReplaceTarget] = useState<ResumeItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ResumeItem | null>(null);

  useEffect(() => {
    const promise = dispatch(fetchResumesThunk());
    return () => {
      promise.abort();
    };
  }, [dispatch]);

  const sortedResumes = useMemo(() => {
    return [...resumes].sort((a, b) => {
      if (a.isCurrent !== b.isCurrent) {
        return a.isCurrent ? -1 : 1;
      }
      const timeA = new Date(a.uploadedAt).getTime();
      const timeB = new Date(b.uploadedAt).getTime();
      return sortOrder === 'newest' ? timeB - timeA : timeA - timeB;
    });
  }, [resumes, sortOrder]);

  const remainingSlots = Math.max(0, maxResumesPerUser - totalCount);
  const isLimitReached = remainingSlots === 0;
  const isMutating =
    uploading ||
    Boolean(replacingId) ||
    Boolean(activatingId) ||
    Boolean(deletingId);
  const isAnyDownloading = Boolean(downloadingId);
  const isMutationBlocked = loading || isMutating || fetchStatus !== 'success';

  const retryFetch = useCallback(() => {
    void dispatch(fetchResumesThunk());
  }, [dispatch]);

  const toggleSortOrder = useCallback(() => {
    setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'));
  }, []);

  const openUploadModal = useCallback(() => {
    if (isMutationBlocked) return;
    setReplaceTarget(null);
    setModalError(null);
    dispatch(clearResumeError());
    setUploadModalOpen(true);
  }, [dispatch, isMutationBlocked]);

  const openReplaceModal = useCallback(
    (resume: ResumeItem) => {
      if (isMutationBlocked) return;
      setReplaceTarget(resume);
      setModalError(null);
      dispatch(clearResumeError());
      setUploadModalOpen(true);
    },
    [dispatch, isMutationBlocked],
  );

  const closeUploadModal = useCallback(() => {
    setUploadModalOpen(false);
    setReplaceTarget(null);
    setModalError(null);
  }, []);

  const submitFile = useCallback(
    async (file: File) => {
      if (isMutationBlocked) return false;
      const validationError = validateResumeFile(file, rules);
      if (validationError) {
        setModalError(validationError);
        return false;
      }

      setModalError(null);

      try {
        if (replaceTarget) {
          await dispatch(
            replaceResumeThunk({ resumeId: replaceTarget.id, file }),
          ).unwrap();
        } else {
          await dispatch(uploadResumeThunk(file)).unwrap();
        }
        setUploadModalOpen(false);
        setReplaceTarget(null);
        return true;
      } catch (err) {
        const message =
          typeof err === 'object' && err !== null && 'message' in err
            ? String((err as { message: unknown }).message)
            : replaceTarget
              ? 'Failed to replace resume. Your previous resume is still active.'
              : 'Failed to upload resume. Please try again.';
        setModalError(message);
        return false;
      }
    },
    [dispatch, isMutationBlocked, replaceTarget, rules],
  );

  const handleSetPrimary = useCallback(
    (resumeId: string) => {
      if (isMutationBlocked) return;
      const target = resumes.find((item) => item.id === resumeId);
      if (target?.scanStatus === 'INFECTED') {
        dispatch(
          setResumeError(
            'This resume is blocked for security reasons and cannot be set as primary.',
          ),
        );
        return;
      }
      void dispatch(activateResumeThunk(resumeId));
    },
    [dispatch, isMutationBlocked, resumes],
  );

  const handleViewResume = useCallback(
    (resume: ResumeItem) => {
      if (downloadingId) return;
      void dispatch(downloadResumeThunk(resume));
    },
    [dispatch, downloadingId],
  );

  const requestDelete = useCallback(
    (resume: ResumeItem) => {
      if (isMutationBlocked) return;
      setDeleteTarget(resume);
    },
    [isMutationBlocked],
  );

  const cancelDelete = useCallback(() => {
    setDeleteTarget(null);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget || isMutationBlocked) return;
    const wasCurrent = deleteTarget.isCurrent;
    try {
      await dispatch(deleteResumeThunk(deleteTarget.id)).unwrap();
      if (wasCurrent) {
        // Sync the newly promoted primary resume from Identity-service
        void dispatch(fetchResumesThunk());
      }
    } catch {
      // Error state is managed by resumeSlice
    } finally {
      setDeleteTarget(null);
    }
  }, [deleteTarget, dispatch, isMutationBlocked]);

  const clearError = useCallback(() => {
    dispatch(clearResumeError());
  }, [dispatch]);

  const clearSuccess = useCallback(() => {
    dispatch(clearResumeSuccess());
  }, [dispatch]);

  return {
    resumes: sortedResumes,
    currentResume,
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
  };
};
