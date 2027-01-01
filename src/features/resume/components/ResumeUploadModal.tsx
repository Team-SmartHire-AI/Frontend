import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react';
import { Alert, Button } from '../../../components/ui';
import {
  formatAcceptedFormats,
  formatMaxSizeLabel,
  formatResumeSize,
} from '../constants/resume.constants';
import type { ResumeItem, ResumeRules } from '../types/resume.types';

interface ResumeUploadModalProps {
  isOpen: boolean;
  rules: ResumeRules;
  replaceTarget: ResumeItem | null;
  submitting: boolean;
  error: string | null;
  onClose: () => void;
  onSubmitFile: (file: File) => Promise<boolean>;
}

const UploadCloudIcon = () => (
  <svg
    className="h-6 w-6 text-[#5948ce]"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M12 16V7m0 0-3.5 3.5M12 7l3.5 3.5M4.75 16.25a3.75 3.75 0 0 1 1.4-7.24 5.25 5.25 0 0 1 10.17-.92 3.5 3.5 0 0 1 2.93 5.91"
    />
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M7.5 19.25h9"
    />
  </svg>
);

export const ResumeUploadModal = ({
  isOpen,
  rules,
  replaceTarget,
  submitting,
  error,
  onClose,
  onSubmitFile,
}: ResumeUploadModalProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  if (!isOpen) return null;

  const isReplacing = Boolean(replaceTarget);
  const formatsLabel = formatAcceptedFormats(rules.acceptedFormats);
  const maxSizeLabel = formatMaxSizeLabel(rules.maxSizeBytes);
  const acceptAttribute = rules.acceptedFormats.join(',');

  const handleClose = () => {
    setSelectedFile(null);
    setIsDragging(false);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
    onClose();
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setSelectedFile(file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0] ?? null;
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleSubmit = async () => {
    if (!selectedFile) return;
    const succeeded = await onSubmitFile(selectedFile);
    if (succeeded) {
      setSelectedFile(null);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#101b35]/45 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resume-upload-modal-title"
    >
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#e6eaf3] bg-white p-4 shadow-xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="resume-upload-modal-title"
              className="text-base font-bold text-[#101b35] sm:text-lg"
            >
              {isReplacing ? 'Replace resume' : 'Add resume'}
            </h2>
            <p className="mt-1 break-words text-xs leading-relaxed text-[#64748b]">
              {isReplacing
                ? replaceTarget?.isCurrent
                  ? `Uploading a new file will replace "${replaceTarget.fileName}" and keep it as your primary resume. If the upload fails, your previous resume stays active.`
                  : `Uploading a new file will replace "${replaceTarget?.fileName}". Your current primary resume will remain unchanged.`
                : 'The newly uploaded resume will be set as your primary CV for future applications.'}
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={handleClose}
            aria-label="Close modal"
            className="cursor-pointer rounded-lg p-1 text-[#94a3b8] transition-colors hover:bg-[#f3f5fa] hover:text-[#101b35] disabled:opacity-50"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18 18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Accepted formats & size limit displayed BEFORE file selection */}
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-[#e6eaf3] bg-[#f6f7fc] px-3.5 py-2.5 text-xs text-[#475569]">
          <span className="font-semibold text-[#101b35]">Accepted formats:</span>
          <span>{formatsLabel}</span>
          <span className="text-[#cbd5e1]">•</span>
          <span className="font-semibold text-[#101b35]">Max size:</span>
          <span>{maxSizeLabel}</span>
        </div>

        {error && (
          <div className="mt-4">
            <Alert type="error" title="Upload failed" description={error} />
          </div>
        )}

        <div
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`mt-4 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors sm:px-6 sm:py-8 ${
            isDragging
              ? 'border-[#5948ce] bg-[#f0eeff]/60'
              : 'border-[#dce1eb] bg-[#fafbfe] hover:border-[#b8b0ee]'
          }`}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#f0eeff]">
            <UploadCloudIcon />
          </div>

          {selectedFile ? (
            <div className="mt-3 w-full min-w-0">
              <p className="break-all text-sm font-semibold text-[#101b35]">
                {selectedFile.name}
              </p>
              <p className="mt-0.5 text-xs text-[#64748b]">
                {formatResumeSize(selectedFile.size)}
              </p>
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setSelectedFile(null);
                  if (inputRef.current) inputRef.current.value = '';
                }}
                className="mt-2 cursor-pointer text-xs font-semibold text-[#5948ce] hover:text-[#4636b2] disabled:opacity-50"
              >
                Choose a different file
              </button>
            </div>
          ) : (
            <div className="mt-3">
              <p className="text-sm font-medium text-[#101b35]">
                Drag and drop your resume here, or{' '}
                <label
                  htmlFor="resume-file-input"
                  className="cursor-pointer font-semibold text-[#5948ce] hover:text-[#4636b2]"
                >
                  browse files
                </label>
              </p>
              <p className="mt-1 text-xs text-[#94a3b8]">
                {formatsLabel} · Up to {maxSizeLabel}
              </p>
            </div>
          )}

          <input
            ref={inputRef}
            id="resume-file-input"
            type="file"
            accept={acceptAttribute}
            onChange={handleFileChange}
            disabled={submitting}
            className="sr-only"
          />
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
          <Button
            type="button"
            variant="neutral"
            size="md"
            disabled={submitting}
            onClick={handleClose}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="purple"
            size="md"
            loading={submitting}
            disabled={!selectedFile}
            onClick={() => {
              void handleSubmit();
            }}
            className="w-full sm:w-auto"
          >
            {isReplacing ? 'Replace resume' : 'Upload resume'}
          </Button>
        </div>
      </div>
    </div>
  );
};
