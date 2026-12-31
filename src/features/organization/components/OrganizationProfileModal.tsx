import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { RichTextEditor } from '../../../components/ui';
import { isRichTextEmpty, sanitizeRichTextHtml } from '../../../utils/richText';
import type {
  OrganizationProfile,
  OrganizationProfileFieldErrorKey,
  OrganizationProfileFieldErrors,
  OrganizationProfileFormValues,
} from '../types/organization.types';

interface OrganizationProfileModalProps {
  isOpen: boolean;
  initialProfile: OrganizationProfile | null;
  saving?: boolean;
  fieldErrors?: OrganizationProfileFieldErrors;
  onClose: () => void;
  onSave: (values: OrganizationProfileFormValues) => void | Promise<void>;
}

type FieldErrors = Partial<Record<OrganizationProfileFieldErrorKey, string>>;

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const OrganizationProfileModal = ({
  isOpen,
  initialProfile,
  saving = false,
  fieldErrors: apiFieldErrors = {},
  onClose,
  onSave,
}: OrganizationProfileModalProps) => {
  const [name, setName] = useState(initialProfile?.name ?? '');
  const [shortDescription, setShortDescription] = useState(
    initialProfile?.shortDescription ?? ''
  );
  const [location, setLocation] = useState(initialProfile?.location ?? '');
  const [industry, setIndustry] = useState(initialProfile?.industry ?? '');
  const [employeeCount, setEmployeeCount] = useState(
    initialProfile?.employeeCount != null
      ? String(initialProfile.employeeCount)
      : '',
  );
  const [websiteUrl, setWebsiteUrl] = useState(
    initialProfile?.websiteUrl ?? ''
  );
  const [tags, setTags] = useState<string[]>(initialProfile?.tags ?? []);
  const [tagInput, setTagInput] = useState('');
  const [about, setAbout] = useState(initialProfile?.about ?? '');
  const [localErrors, setLocalErrors] = useState<FieldErrors>({});
  const [dismissedApiFields, setDismissedApiFields] = useState<
    Set<OrganizationProfileFieldErrorKey>
  >(new Set());

  const formRef = useRef<HTMLFormElement | null>(null);

  const scrollToFirstError = useCallback(() => {
    const form = formRef.current;
    if (!form) return;

    const firstAlert = form.querySelector<HTMLElement>('[role="alert"]');
    if (!firstAlert) return;

    const container = firstAlert.parentElement;
    const input = container?.querySelector<HTMLElement>('input');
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

  const isEditing = Boolean(initialProfile);

  const activeApiErrors: FieldErrors = {};
  for (const [key, msg] of Object.entries(apiFieldErrors) as Array<
    [OrganizationProfileFieldErrorKey, string | undefined]
  >) {
    if (msg && !dismissedApiFields.has(key)) {
      activeApiErrors[key] = msg;
    }
  }
  const errors: FieldErrors = { ...activeApiErrors, ...localErrors };

  const clearFieldError = (field: keyof FieldErrors) => {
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

  const handleAddTag = () => {
    if (tagInput.length > 0 && tagInput.trim().length === 0) {
      setLocalErrors((prev) => ({
        ...prev,
        tagInput: 'Tag cannot be empty or whitespace only.',
      }));
      return;
    }

    const trimmed = tagInput.trim();
    if (!trimmed) {
      setLocalErrors((prev) => ({
        ...prev,
        tagInput: 'Enter a tag before adding.',
      }));
      return;
    }

    const exists = tags.some(
      (tag) => tag.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      setLocalErrors((prev) => ({
        ...prev,
        tagInput: 'This tag has already been added.',
      }));
      return;
    }

    setTags((prev) => [...prev, trimmed]);
    setTagInput('');
    clearFieldError('tagInput');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags((prev) => prev.filter((tag) => tag !== tagToRemove));
  };

  const validate = (): boolean => {
    const nextErrors: FieldErrors = {};

    if (!name.trim()) {
      nextErrors.name = 'Company name is required.';
    }
    if (!shortDescription.trim()) {
      nextErrors.shortDescription = 'Short description is required.';
    }
    if (!location.trim()) {
      nextErrors.location = 'Location is required.';
    }
    if (!industry.trim()) {
      nextErrors.industry = 'Industry is required.';
    }
    if (employeeCount.length > 0) {
      if (!employeeCount.trim()) {
        nextErrors.employeeCount =
          'Number of employees cannot be whitespace only.';
      } else if (!/^\d+$/.test(employeeCount.trim()) || Number(employeeCount.trim()) <= 0) {
        nextErrors.employeeCount =
          'Number of employees must be a positive whole number.';
      } else if (Number(employeeCount.trim()) > 10_000_000) {
        nextErrors.employeeCount =
          'Number of employees must not exceed 10,000,000.';
      }
    }
    if (websiteUrl.length > 0 && !websiteUrl.trim()) {
      nextErrors.websiteUrl = 'Website link cannot be whitespace only.';
    } else if (websiteUrl.trim() && !isValidHttpUrl(websiteUrl.trim())) {
      nextErrors.websiteUrl =
        'Enter a valid website URL (e.g. https://example.com).';
    }
    if (isRichTextEmpty(about)) {
      nextErrors.about = 'About company is required.';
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
      name: name.trim(),
      shortDescription: shortDescription.trim(),
      location: location.trim(),
      industry: industry.trim(),
      employeeCount: employeeCount.trim(),
      websiteUrl: websiteUrl.trim(),
      tags,
      about: sanitizeRichTextHtml(about),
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
      aria-labelledby="org-profile-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#e6eaf3] bg-[#ffffff] shadow-xl">
        <div className="flex items-center justify-between border-b border-[#eef1f7] px-6 py-4">
          <div>
            <h2
              id="org-profile-modal-title"
              className="text-lg font-semibold text-[#101b35]"
            >
              {isEditing
                ? 'Edit organization profile'
                : 'Set up organization profile'}
            </h2>
            <p className="mt-0.5 text-xs text-[#6b7280]">
              Provide your company details to showcase on your organization
              profile.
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
          <div>
            <label
              htmlFor="org-name"
              className="mb-1.5 block text-xs font-medium text-[#4b5563]"
            >
              Company name <span className="text-[#dc2626]">*</span>
            </label>
            <input
              id="org-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearFieldError('name');
              }}
              placeholder="e.g. Nexa Labs"
              className={inputClass(Boolean(errors.name))}
            />
            {errors.name && (
              <p role="alert" className="mt-1 text-xs font-medium text-[#dc2626]">
                {errors.name}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="org-short-description"
              className="mb-1.5 block text-xs font-medium text-[#4b5563]"
            >
              Short description <span className="text-[#dc2626]">*</span>
            </label>
            <input
              id="org-short-description"
              type="text"
              value={shortDescription}
              onChange={(e) => {
                setShortDescription(e.target.value);
                clearFieldError('shortDescription');
              }}
              placeholder="A brief tagline about your organization"
              className={inputClass(Boolean(errors.shortDescription))}
            />
            {errors.shortDescription && (
              <p role="alert" className="mt-1 text-xs font-medium text-[#dc2626]">
                {errors.shortDescription}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="org-location"
                className="mb-1.5 block text-xs font-medium text-[#4b5563]"
              >
                Location <span className="text-[#dc2626]">*</span>
              </label>
              <input
                id="org-location"
                type="text"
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

            <div>
              <label
                htmlFor="org-industry"
                className="mb-1.5 block text-xs font-medium text-[#4b5563]"
              >
                Industry <span className="text-[#dc2626]">*</span>
              </label>
              <input
                id="org-industry"
                type="text"
                value={industry}
                onChange={(e) => {
                  setIndustry(e.target.value);
                  clearFieldError('industry');
                }}
                placeholder="e.g. Information Technology"
                className={inputClass(Boolean(errors.industry))}
              />
              {errors.industry && (
                <p
                  role="alert"
                  className="mt-1 text-xs font-medium text-[#dc2626]"
                >
                  {errors.industry}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="org-employees"
                className="mb-1.5 block text-xs font-medium text-[#4b5563]"
              >
                Number of employees{' '}
                <span className="text-[#94a3b8]">(optional)</span>
              </label>
              <input
                id="org-employees"
                type="text"
                inputMode="numeric"
                value={employeeCount}
                onChange={(e) => {
                  setEmployeeCount(e.target.value);
                  clearFieldError('employeeCount');
                }}
                placeholder="e.g. 50"
                className={inputClass(Boolean(errors.employeeCount))}
              />
              {errors.employeeCount && (
                <p
                  role="alert"
                  className="mt-1 text-xs font-medium text-[#dc2626]"
                >
                  {errors.employeeCount}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="org-website"
                className="mb-1.5 block text-xs font-medium text-[#4b5563]"
              >
                Website link <span className="text-[#94a3b8]">(optional)</span>
              </label>
              <input
                id="org-website"
                type="url"
                value={websiteUrl}
                onChange={(e) => {
                  setWebsiteUrl(e.target.value);
                  clearFieldError('websiteUrl');
                }}
                placeholder="https://example.com"
                className={inputClass(Boolean(errors.websiteUrl))}
              />
              {errors.websiteUrl && (
                <p
                  role="alert"
                  className="mt-1 text-xs font-medium text-[#dc2626]"
                >
                  {errors.websiteUrl}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="org-tag-input"
              className="mb-1.5 block text-xs font-medium text-[#4b5563]"
            >
              Tags <span className="text-[#94a3b8]">(optional)</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                id="org-tag-input"
                type="text"
                value={tagInput}
                onChange={(e) => {
                  setTagInput(e.target.value);
                  clearFieldError('tagInput');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
                placeholder="Add a specialization or tag"
                className={inputClass(Boolean(errors.tagInput))}
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#cbd5e1] bg-[#f8f9fc] px-3.5 py-2.5 text-xs font-semibold text-[#101b35] transition-colors hover:border-[#5b46f6] hover:text-[#5b46f6]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add</span>
              </button>
            </div>
            {errors.tagInput && (
              <p role="alert" className="mt-1 text-xs font-medium text-[#dc2626]">
                {errors.tagInput}
              </p>
            )}

            {tags.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#e6eaf3] bg-[#f8f9fc] px-2.5 py-1 text-xs font-medium text-[#4b5563]"
                  >
                    <span>{tag}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      aria-label={`Remove ${tag}`}
                      className="rounded-full p-0.5 text-[#94a3b8] hover:bg-[#e2e8f0] hover:text-[#101b35]"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <RichTextEditor
            id="org-about"
            label="About company *"
            value={about}
            onChange={(html) => {
              setAbout(html);
              clearFieldError('about');
            }}
            placeholder="Describe your company mission, culture, and what you build..."
            error={errors.about}
          />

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
              {saving
                ? 'Saving...'
                : isEditing
                  ? 'Save changes'
                  : 'Save profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
