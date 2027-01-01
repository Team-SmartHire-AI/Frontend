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

export interface ResumeState {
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
