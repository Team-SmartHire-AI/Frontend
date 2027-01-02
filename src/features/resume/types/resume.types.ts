export type ResumeScanStatus = 'PENDING' | 'CLEAN' | 'INFECTED' | 'FAILED';

export interface ResumeItem {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  isCurrent: boolean;
  scanStatus: ResumeScanStatus;
  uploadedAt: string;
}

export interface ResumeRules {
  acceptedFormats: string[];
  acceptedMimeTypes: string[];
  maxSizeBytes: number;
  maxResumesPerUser: number;
}

export interface ResumeListData {
  resumes: ResumeItem[];
  currentResume: ResumeItem | null;
  totalCount: number;
  maxResumesPerUser: number;
}

export type ResumeSortOrder = 'newest' | 'oldest';

export type ResumeFetchStatus = 'idle' | 'loading' | 'success' | 'failed';

export interface ResumeState {
  sessionVersion: number;
  ownerId: string | null;
  activeRequests: Record<string, number>;
  activeFetchRequestId: string | null;
  fetchStatus: ResumeFetchStatus;
  resumes: ResumeItem[];
  currentResume: ResumeItem | null;
  rules: ResumeRules;
  totalCount: number;
  maxResumesPerUser: number;
  loading: boolean;
  uploading: boolean;
  replacingId: string | null;
  activatingId: string | null;
  deletingId: string | null;
  downloadingId: string | null;
  error: string | null;
  successMessage: string | null;
}

export interface ResumeCardProps {
  resume: ResumeItem;
  isReplacing?: boolean;
  isActivating?: boolean;
  isDeleting?: boolean;
  isDownloading?: boolean;
  isAnyDownloading?: boolean;
  isMutating?: boolean;
  onSetPrimary: (resumeId: string) => void;
  onView: (resume: ResumeItem) => void;
  onReplace: (resume: ResumeItem) => void;
  onDelete: (resume: ResumeItem) => void;
}

export interface ResumeUploadModalProps {
  isOpen: boolean;
  rules: ResumeRules;
  replaceTarget: ResumeItem | null;
  submitting: boolean;
  error: string | null;
  onClose: () => void;
  onSubmitFile: (file: File) => Promise<boolean>;
}

export interface ResumeThunkError {
  message: string;
  kind: 'denied' | 'request' | 'stale';
}
