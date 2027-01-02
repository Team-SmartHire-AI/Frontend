import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { X } from 'lucide-react';
import type {
  CandidateEducation,
  CandidateExperience,
  TimelineEntryFieldErrorKey,
  TimelineEntryFieldErrors,
} from '../types/candidateProfile.types';
import { DatePickerField } from './DatePickerField';

export type TimelineModalMode = 'experience' | 'education';

export interface TimelineModalSubmitValues {
  primary: string;
  secondary: string;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
}

interface CandidateTimelineModalProps {
  isOpen: boolean;
  mode: TimelineModalMode;
  initialItem?: CandidateExperience | CandidateEducation | null;
  saving?: boolean;
  apiError?: string | null;
  fieldErrors?: TimelineEntryFieldErrors;
  onClose: () => void;
  onSave: (values: TimelineModalSubmitValues) => void | Promise<void>;
}

const TEXT_MAX_LENGTH = 120;

function isValidPastIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const parsed = new Date(y, m - 1, d);
  if (
    parsed.getFullYear() !== y ||
    parsed.getMonth() !== m - 1 ||
    parsed.getDate() !== d
  ) {
    return false;
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return parsed.getTime() <= today.getTime();
}

export const CandidateTimelineModal = ({
  isOpen,
  mode,
  initialItem = null,
  saving = false,
  apiError = null,
  fieldErrors: apiFieldErrors = {},
  onClose,
  onSave,
}: CandidateTimelineModalProps) => {
  const isExperience = mode === 'experience';
  const primaryKey: TimelineEntryFieldErrorKey = isExperience
    ? 'companyName'
    : 'institute';
  const secondaryKey: TimelineEntryFieldErrorKey = isExperience
    ? 'jobRole'
    : 'course';

  const initialPrimary = initialItem
    ? 'companyName' in initialItem
      ? initialItem.companyName
      : initialItem.institute
    : '';
  const initialSecondary = initialItem
    ? 'jobRole' in initialItem
      ? initialItem.jobRole
      : initialItem.course
    : '';

  const [primary, setPrimary] = useState(initialPrimary);
  const [secondary, setSecondary] = useState(initialSecondary);
  const [startDate, setStartDate] = useState(initialItem?.startDate ?? '');
  const [endDate, setEndDate] = useState(
    initialItem?.isCurrent ? '' : (initialItem?.endDate ?? ''),
  );
  const [isCurrent, setIsCurrent] = useState(initialItem?.isCurrent ?? false);
  const [localErrors, setLocalErrors] = useState<TimelineEntryFieldErrors>({});
  const [dismissedApiFields, setDismissedApiFields] = useState<
    Set<TimelineEntryFieldErrorKey>
  >(new Set());

  const formRef = useRef<HTMLFormElement | null>(null);

  const scrollToFirstError = useCallback(() => {
    const form = formRef.current;
    if (!form) return;

    const firstAlert = form.querySelector<HTMLElement>('[role="alert"]');
    if (!firstAlert) return;

    const container = firstAlert.parentElement;
    const input = container?.querySelector<HTMLElement>('input, button');
    const target = input ?? firstAlert;

    if (typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (input instanceof HTMLInputElement) {
      input.focus({ preventScroll: true });
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    if (Object.keys(apiFieldErrors).length === 0) return;
    const frameId = requestAnimationFrame(() => {
      scrollToFirstError();
    });
    return () => cancelAnimationFrame(frameId);
  }, [apiFieldErrors, isOpen, scrollToFirstError]);

  if (!isOpen) return null;

  const activeApiErrors: TimelineEntryFieldErrors = {};
  for (const [key, msg] of Object.entries(apiFieldErrors) as Array<
    [TimelineEntryFieldErrorKey, string | undefined]
  >) {
    if (msg && !dismissedApiFields.has(key)) {
      activeApiErrors[key] = msg;
    }
  }
  const errors: TimelineEntryFieldErrors = {
    ...activeApiErrors,
    ...localErrors,
  };

  const clearFieldError = (field: TimelineEntryFieldErrorKey) => {
    setDismissedApiFields((prev) => {
      if (prev.has(field)) return prev;
      const next = new Set(prev);
      next.add(field);
      return next;
    });
    setLocalErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const primaryLabel = isExperience ? 'Company name' : 'Institute';
  const secondaryLabel = isExperience ? 'Job role' : 'Course';
  const primaryPlaceholder = isExperience
    ? 'e.g. Nexa Labs'
    : 'e.g. Cochin University of Science and Technology';
  const secondaryPlaceholder = isExperience
    ? 'e.g. Software Engineer'
    : 'e.g. B.Tech in Computer Science';
  const presentLabel = isExperience
    ? 'Currently working here (Present)'
    : 'Currently studying here (Present)';
  const modalTitle = initialItem
    ? isExperience
      ? 'Edit experience'
      : 'Edit education'
    : isExperience
      ? 'Add experience'
      : 'Add education';

  const validate = (): boolean => {
    const nextErrors: TimelineEntryFieldErrors = {};
    const trimmedPrimary = primary.trim();
    const trimmedSecondary = secondary.trim();

    if (!trimmedPrimary) {
      nextErrors[primaryKey] = `${primaryLabel} is required`;
    } else if (trimmedPrimary.length > TEXT_MAX_LENGTH) {
      nextErrors[primaryKey] =
        `${primaryLabel} must not exceed ${TEXT_MAX_LENGTH} characters`;
    }

    if (!trimmedSecondary) {
      nextErrors[secondaryKey] = `${secondaryLabel} is required`;
    } else if (trimmedSecondary.length > TEXT_MAX_LENGTH) {
      nextErrors[secondaryKey] =
        `${secondaryLabel} must not exceed ${TEXT_MAX_LENGTH} characters`;
    }

    if (!startDate) {
      nextErrors.startDate = 'Start date is required';
    } else if (!isValidPastIsoDate(startDate)) {
      nextErrors.startDate =
        'Start date must be a valid date and cannot be in the future';
    }

    if (!isCurrent) {
      if (!endDate) {
        nextErrors.endDate = 'End date is required unless marked as present';
      } else if (!isValidPastIsoDate(endDate)) {
        nextErrors.endDate =
          'End date must be a valid date and cannot be in the future';
      } else if (startDate && endDate < startDate) {
        nextErrors.endDate = 'End date cannot be earlier than start date';
      }
    }

    setLocalErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) {
      requestAnimationFrame(() => {
        scrollToFirstError();
      });
      return;
    }

    setDismissedApiFields(new Set());
    void onSave({
      primary: primary.trim(),
      secondary: secondary.trim(),
      startDate,
      endDate: isCurrent ? null : endDate,
      isCurrent,
    });
  };

  const inputClass = (hasError: boolean) =>
    `w-full rounded-xl border bg-[#ffffff] px-3.5 py-2.5 text-sm text-[#101b35] placeholder:text-[#94a3b8] outline-none transition-colors focus:border-[#5b46f6] ${
      hasError ? 'border-[#dc2626]' : 'border-[#cbd5e1]'
    }`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="candidate-timeline-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/50 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#e6eaf3] bg-[#ffffff] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#e6eaf3] pb-4">
          <div>
            <h2
              id="candidate-timeline-modal-title"
              className="text-lg font-bold text-[#101b35]"
            >
              {modalTitle}
            </h2>
            <p className="mt-1 text-xs text-[#6b7280]">
              {isExperience
                ? 'Add your work history and role duration.'
                : 'Add your academic background and study duration.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${modalTitle.toLowerCase()} modal`}
            className="rounded-lg p-1.5 text-[#6b7280] transition-colors hover:bg-[#f1f5f9] hover:text-[#101b35]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form
          ref={formRef}
          onSubmit={handleSubmit}
          noValidate
          className="mt-5 space-y-4"
        >
          {apiError && Object.keys(errors).length === 0 && (
            <p
              role="alert"
              className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-xs font-medium text-[#dc2626]"
            >
              {apiError}
            </p>
          )}

          <div>
            <label
              htmlFor="timeline-primary-field"
              className="mb-1.5 block text-xs font-medium text-[#4b5563]"
            >
              {primaryLabel} <span className="text-[#dc2626]">*</span>
            </label>
            <input
              id="timeline-primary-field"
              type="text"
              maxLength={TEXT_MAX_LENGTH}
              value={primary}
              onChange={(e) => {
                setPrimary(e.target.value);
                clearFieldError(primaryKey);
              }}
              placeholder={primaryPlaceholder}
              className={inputClass(Boolean(errors[primaryKey]))}
            />
            {errors[primaryKey] && (
              <p
                role="alert"
                className="mt-1 text-xs font-medium text-[#dc2626]"
              >
                {errors[primaryKey]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="timeline-secondary-field"
              className="mb-1.5 block text-xs font-medium text-[#4b5563]"
            >
              {secondaryLabel} <span className="text-[#dc2626]">*</span>
            </label>
            <input
              id="timeline-secondary-field"
              type="text"
              maxLength={TEXT_MAX_LENGTH}
              value={secondary}
              onChange={(e) => {
                setSecondary(e.target.value);
                clearFieldError(secondaryKey);
              }}
              placeholder={secondaryPlaceholder}
              className={inputClass(Boolean(errors[secondaryKey]))}
            />
            {errors[secondaryKey] && (
              <p
                role="alert"
                className="mt-1 text-xs font-medium text-[#dc2626]"
              >
                {errors[secondaryKey]}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <DatePickerField
                id="timeline-start-date"
                label="Start date *"
                value={startDate}
                placeholder="Select start date"
                onChange={(iso) => {
                  setStartDate(iso);
                  clearFieldError('startDate');
                }}
                error={errors.startDate}
              />
            </div>

            <div>
              <DatePickerField
                id="timeline-end-date"
                label="End date"
                value={endDate}
                placeholder="Select end date"
                disabled={isCurrent}
                onChange={(iso) => {
                  setEndDate(iso);
                  clearFieldError('endDate');
                }}
                error={errors.endDate}
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#e6eaf3] bg-[#f8f9fc] px-3.5 py-2.5 text-xs font-medium text-[#101b35]">
            <input
              type="checkbox"
              checked={isCurrent}
              onChange={(e) => {
                const checked = e.target.checked;
                setIsCurrent(checked);
                if (checked) {
                  setEndDate('');
                }
                clearFieldError('endDate');
              }}
              className="h-4 w-4 cursor-pointer accent-[#5b46f6]"
            />
            <span>{presentLabel}</span>
          </label>

          <div className="flex items-center justify-end gap-3 border-t border-[#e6eaf3] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-[#cbd5e1] bg-[#ffffff] px-4 py-2 text-xs font-semibold text-[#4b5563] transition-colors hover:bg-[#f8f9fc] disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#5b46f6] px-4 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#4c38e8] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
