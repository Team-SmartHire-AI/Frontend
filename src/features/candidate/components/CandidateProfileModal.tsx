import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { X } from 'lucide-react';
import type {
  CandidateProfile,
  CandidateProfileFieldErrorKey,
  CandidateProfileFieldErrors,
  CandidateProfileFormValues,
} from '../types/candidateProfile.types';
import { DatePickerField } from './DatePickerField';

interface CandidateProfileModalProps {
  isOpen: boolean;
  initialName?: string;
  initialProfile: CandidateProfile | null;
  saving?: boolean;
  apiError?: string | null;
  fieldErrors?: CandidateProfileFieldErrors;
  onClose: () => void;
  onSave: (values: CandidateProfileFormValues) => void | Promise<void>;
}

const NAME_MAX_LENGTH = 255;
const HEADLINE_MAX_LENGTH = 120;
const PHONE_MIN_LENGTH = 10;
const PHONE_MAX_LENGTH = 10;
const LOCATION_MAX_LENGTH = 120;
const URL_MAX_LENGTH = 300;
const ABOUT_MAX_LENGTH = 2000;

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const CandidateProfileModal = ({
  isOpen,
  initialName = '',
  initialProfile,
  saving = false,
  apiError = null,
  fieldErrors: apiFieldErrors = {},
  onClose,
  onSave,
}: CandidateProfileModalProps) => {
  const [name, setName] = useState(initialName || initialProfile?.name || '');
  const [headline, setHeadline] = useState(initialProfile?.headline ?? '');
  const [phone, setPhone] = useState(initialProfile?.phone ?? '');
  const [location, setLocation] = useState(initialProfile?.location ?? '');
  const [dateOfBirth, setDateOfBirth] = useState(
    initialProfile?.dateOfBirth ?? '',
  );
  const [portfolioUrl, setPortfolioUrl] = useState(
    initialProfile?.portfolioUrl ?? '',
  );
  const [linkedinUrl, setLinkedinUrl] = useState(
    initialProfile?.linkedinUrl ?? '',
  );
  const [githubUrl, setGithubUrl] = useState(initialProfile?.githubUrl ?? '');
  const [about, setAbout] = useState(initialProfile?.about ?? '');
  const [localErrors, setLocalErrors] = useState<CandidateProfileFieldErrors>(
    {},
  );
  const [dismissedApiFields, setDismissedApiFields] = useState<
    Set<CandidateProfileFieldErrorKey>
  >(new Set());

  const formRef = useRef<HTMLFormElement | null>(null);

  const scrollToFirstError = useCallback(() => {
    const form = formRef.current;
    if (!form) return;

    const firstAlert = form.querySelector<HTMLElement>('[role="alert"]');
    if (!firstAlert) return;

    const container = firstAlert.parentElement;
    const input = container?.querySelector<HTMLElement>('input, textarea, button');
    const target = input ?? firstAlert;

    if (typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (
      input instanceof HTMLInputElement ||
      input instanceof HTMLTextAreaElement
    ) {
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

  const activeApiErrors: CandidateProfileFieldErrors = {};
  for (const [key, msg] of Object.entries(apiFieldErrors) as Array<
    [CandidateProfileFieldErrorKey, string | undefined]
  >) {
    if (msg && !dismissedApiFields.has(key)) {
      activeApiErrors[key] = msg;
    }
  }
  const errors: CandidateProfileFieldErrors = {
    ...activeApiErrors,
    ...localErrors,
  };

  const clearFieldError = (field: CandidateProfileFieldErrorKey) => {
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

  const validate = (): boolean => {
    const nextErrors: CandidateProfileFieldErrors = {};

    if (name.length > 0 && !name.trim()) {
      nextErrors.name = 'Name cannot be whitespace only.';
    } else if (initialName.trim() && !name.trim()) {
      nextErrors.name = 'Name cannot be empty.';
    } else if (name.trim().length > NAME_MAX_LENGTH) {
      nextErrors.name = `Name must not exceed ${NAME_MAX_LENGTH} characters.`;
    }

    if (headline.length > 0 && !headline.trim()) {
      nextErrors.headline = 'Headline cannot be whitespace only.';
    } else if (headline.trim().length > HEADLINE_MAX_LENGTH) {
      nextErrors.headline = `Headline must not exceed ${HEADLINE_MAX_LENGTH} characters.`;
    }

    if (phone.length > 0) {
      if (!phone.trim()) {
        nextErrors.phone = 'Phone number cannot be whitespace only.';
      } else if (!/^\d+$/.test(phone.trim())) {
        nextErrors.phone = 'Phone number must contain numbers only.';
      } else if (
        phone.trim().length < PHONE_MIN_LENGTH ||
        phone.trim().length > PHONE_MAX_LENGTH
      ) {
        nextErrors.phone = 'Phone number must be exactly 10 digits.';
      }
    }

    if (location.length > 0 && !location.trim()) {
      nextErrors.location = 'Location cannot be whitespace only.';
    } else if (location.trim().length > LOCATION_MAX_LENGTH) {
      nextErrors.location = `Location must not exceed ${LOCATION_MAX_LENGTH} characters.`;
    }

    if (dateOfBirth) {
      const parsed = new Date(`${dateOfBirth}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (Number.isNaN(parsed.getTime()) || parsed > today) {
        nextErrors.dateOfBirth = 'Select a valid date of birth in the past.';
      }
    }

    if (portfolioUrl.length > 0) {
      if (!portfolioUrl.trim()) {
        nextErrors.portfolioUrl = 'Portfolio URL cannot be whitespace only.';
      } else if (portfolioUrl.trim().length > URL_MAX_LENGTH) {
        nextErrors.portfolioUrl = `Portfolio URL must not exceed ${URL_MAX_LENGTH} characters.`;
      } else if (!isValidHttpUrl(portfolioUrl.trim())) {
        nextErrors.portfolioUrl =
          'Enter a valid URL (e.g. https://portfolio.dev).';
      }
    }

    if (linkedinUrl.length > 0) {
      if (!linkedinUrl.trim()) {
        nextErrors.linkedinUrl = 'LinkedIn URL cannot be whitespace only.';
      } else if (linkedinUrl.trim().length > URL_MAX_LENGTH) {
        nextErrors.linkedinUrl = `LinkedIn URL must not exceed ${URL_MAX_LENGTH} characters.`;
      } else if (!isValidHttpUrl(linkedinUrl.trim())) {
        nextErrors.linkedinUrl =
          'Enter a valid URL (e.g. https://linkedin.com/in/username).';
      }
    }

    if (githubUrl.length > 0) {
      if (!githubUrl.trim()) {
        nextErrors.githubUrl = 'GitHub URL cannot be whitespace only.';
      } else if (githubUrl.trim().length > URL_MAX_LENGTH) {
        nextErrors.githubUrl = `GitHub URL must not exceed ${URL_MAX_LENGTH} characters.`;
      } else if (!isValidHttpUrl(githubUrl.trim())) {
        nextErrors.githubUrl =
          'Enter a valid URL (e.g. https://github.com/username).';
      }
    }

    if (about.length > 0 && !about.trim()) {
      nextErrors.about = 'About me cannot be whitespace only.';
    } else if (about.trim().length > ABOUT_MAX_LENGTH) {
      nextErrors.about = `About me must not exceed ${ABOUT_MAX_LENGTH} characters.`;
    }

    setLocalErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    if (!validate()) {
      requestAnimationFrame(() => {
        scrollToFirstError();
      });
      return;
    }

    setDismissedApiFields(new Set());
    void onSave({
      name,
      headline,
      phone,
      location,
      dateOfBirth,
      portfolioUrl,
      linkedinUrl,
      githubUrl,
      about,
    });
  };

  const inputClass = (hasError: boolean) =>
    `w-full rounded-xl border bg-[#ffffff] px-3.5 py-2.5 text-sm text-[#101b35] placeholder:text-[#94a3b8] outline-none transition-colors focus:border-[#5b46f6] ${
      hasError ? 'border-[#dc2626]' : 'border-[#cbd5e1]'
    }`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#101b35]/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="candidate-profile-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#e6eaf3] bg-[#ffffff] shadow-xl">
        <div className="flex items-center justify-between border-b border-[#eef1f7] px-6 py-4">
          <div>
            <h2
              id="candidate-profile-modal-title"
              className="text-lg font-semibold text-[#101b35]"
            >
              Edit profile
            </h2>
            <p className="mt-0.5 text-xs text-[#6b7280]">
              Update your contact details and summary visible to recruiters.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#6b7280] transition-colors hover:bg-[#f1f5f9] hover:text-[#101b35]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form
          ref={formRef}
          onSubmit={handleSubmit}
          noValidate
          className="flex-1 space-y-4 overflow-y-auto px-6 py-5"
        >
          {apiError && Object.keys(errors).length === 0 && (
            <p
              role="alert"
              className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-xs font-medium text-[#dc2626]"
            >
              {apiError}
            </p>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="candidate-name"
                className="mb-1.5 block text-xs font-medium text-[#4b5563]"
              >
                Full name
              </label>
              <input
                id="candidate-name"
                type="text"
                maxLength={NAME_MAX_LENGTH}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  clearFieldError('name');
                }}
                placeholder="e.g. Muhammed Mujthab"
                className={inputClass(Boolean(errors.name))}
              />
              {errors.name && (
                <p
                  role="alert"
                  className="mt-1 text-xs font-medium text-[#dc2626]"
                >
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="candidate-headline"
                className="mb-1.5 block text-xs font-medium text-[#4b5563]"
              >
                Headline
              </label>
              <input
                id="candidate-headline"
                type="text"
                maxLength={HEADLINE_MAX_LENGTH}
                value={headline}
                onChange={(e) => {
                  setHeadline(e.target.value);
                  clearFieldError('headline');
                }}
                placeholder="e.g. Full-stack developer · Entry level"
                className={inputClass(Boolean(errors.headline))}
              />
              {errors.headline && (
                <p
                  role="alert"
                  className="mt-1 text-xs font-medium text-[#dc2626]"
                >
                  {errors.headline}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="candidate-phone"
                className="mb-1.5 block text-xs font-medium text-[#4b5563]"
              >
                Phone
              </label>
              <input
                id="candidate-phone"
                type="text"
                inputMode="numeric"
                maxLength={PHONE_MAX_LENGTH}
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  clearFieldError('phone');
                }}
                placeholder="e.g. 9876543210"
                className={inputClass(Boolean(errors.phone))}
              />
              {errors.phone && (
                <p
                  role="alert"
                  className="mt-1 text-xs font-medium text-[#dc2626]"
                >
                  {errors.phone}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="candidate-location"
                className="mb-1.5 block text-xs font-medium text-[#4b5563]"
              >
                Location
              </label>
              <input
                id="candidate-location"
                type="text"
                maxLength={LOCATION_MAX_LENGTH}
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  clearFieldError('location');
                }}
                placeholder="e.g. Kochi, Kerala, India"
                className={inputClass(Boolean(errors.location))}
              />
              {errors.location && (
                <p
                  role="alert"
                  className="mt-1 text-xs font-medium text-[#dc2626]"
                >
                  {errors.location}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <DatePickerField
              id="candidate-dob"
              label="Date of birth"
              value={dateOfBirth}
              onChange={(iso) => {
                setDateOfBirth(iso);
                clearFieldError('dateOfBirth');
              }}
              error={errors.dateOfBirth}
            />

            <div>
              <label
                htmlFor="candidate-portfolio"
                className="mb-1.5 block text-xs font-medium text-[#4b5563]"
              >
                Portfolio
              </label>
              <input
                id="candidate-portfolio"
                type="url"
                maxLength={URL_MAX_LENGTH}
                value={portfolioUrl}
                onChange={(e) => {
                  setPortfolioUrl(e.target.value);
                  clearFieldError('portfolioUrl');
                }}
                placeholder="https://yourportfolio.dev"
                className={inputClass(Boolean(errors.portfolioUrl))}
              />
              {errors.portfolioUrl && (
                <p
                  role="alert"
                  className="mt-1 text-xs font-medium text-[#dc2626]"
                >
                  {errors.portfolioUrl}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="candidate-linkedin"
                className="mb-1.5 block text-xs font-medium text-[#4b5563]"
              >
                LinkedIn
              </label>
              <input
                id="candidate-linkedin"
                type="url"
                maxLength={URL_MAX_LENGTH}
                value={linkedinUrl}
                onChange={(e) => {
                  setLinkedinUrl(e.target.value);
                  clearFieldError('linkedinUrl');
                }}
                placeholder="https://linkedin.com/in/username"
                className={inputClass(Boolean(errors.linkedinUrl))}
              />
              {errors.linkedinUrl && (
                <p
                  role="alert"
                  className="mt-1 text-xs font-medium text-[#dc2626]"
                >
                  {errors.linkedinUrl}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="candidate-github"
                className="mb-1.5 block text-xs font-medium text-[#4b5563]"
              >
                GitHub
              </label>
              <input
                id="candidate-github"
                type="url"
                maxLength={URL_MAX_LENGTH}
                value={githubUrl}
                onChange={(e) => {
                  setGithubUrl(e.target.value);
                  clearFieldError('githubUrl');
                }}
                placeholder="https://github.com/username"
                className={inputClass(Boolean(errors.githubUrl))}
              />
              {errors.githubUrl && (
                <p
                  role="alert"
                  className="mt-1 text-xs font-medium text-[#dc2626]"
                >
                  {errors.githubUrl}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="candidate-about"
              className="mb-1.5 block text-xs font-medium text-[#4b5563]"
            >
              About me
            </label>
            <textarea
              id="candidate-about"
              rows={5}
              maxLength={ABOUT_MAX_LENGTH}
              value={about}
              onChange={(e) => {
                setAbout(e.target.value);
                clearFieldError('about');
              }}
              placeholder="Write a short summary about your experience, skills, and goals..."
              className={`${inputClass(Boolean(errors.about))} resize-y`}
            />
            {errors.about && (
              <p role="alert" className="mt-1 text-xs font-medium text-[#dc2626]">
                {errors.about}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#eef1f7] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-[#cbd5e1] bg-[#ffffff] px-4 py-2 text-sm font-medium text-[#4b5563] transition-colors hover:bg-[#f8f9fc] hover:text-[#101b35] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#5b46f6] px-4 py-2 text-sm font-semibold text-[#ffffff] transition-colors hover:bg-[#4c38e6] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
