import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Camera, FileText, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Alert, Button, ImageCropModal } from '../../../components/ui';
import { useAppSelector } from '../../../store/hooks';
import { isValidImageFile } from '../../../utils/imageUpload';
import { CandidateProfileModal } from '../components/CandidateProfileModal';
import {
  CandidateTimelineModal,
  type TimelineModalMode,
  type TimelineModalSubmitValues,
} from '../components/CandidateTimelineModal';
import { useCandidateProfile } from '../hooks/useCandidateProfile';
import type {
  CandidateEducation,
  CandidateExperience,
  CandidateProfile,
  CandidateProfileFormValues,
} from '../types/candidateProfile.types';

interface CandidateProfilePageProps {
  profile?: CandidateProfile | null;
}

function formatDisplayDate(iso?: string | null): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const parsed = new Date(y, m - 1, d);
  if (
    parsed.getFullYear() !== y ||
    parsed.getMonth() !== m - 1 ||
    parsed.getDate() !== d
  ) {
    return '';
  }
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

const SKILL_MAX_LENGTH = 50;
const SKILLS_MAX_COUNT = 30;

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function formatUploadedDate(value?: string | null): string {
  if (!value) return '';
  const datePart = value.slice(0, 10);
  const formatted = formatDisplayDate(datePart);
  if (formatted) return formatted;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatTimelinePeriod(
  startDate: string,
  endDate: string | null,
  isCurrent: boolean,
): string {
  const start = formatDisplayDate(startDate) || startDate;
  const end = isCurrent ? 'Present' : formatDisplayDate(endDate) || endDate || '';
  return end ? `${start} – ${end}` : start;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function calculateCompletion(
  name: string | undefined,
  email: string | undefined,
  profile: CandidateProfile | null,
): number {
  const fields = [
    Boolean(name?.trim()),
    Boolean(email?.trim()),
    Boolean(profile?.headline?.trim()),
    Boolean(profile?.phone?.trim()),
    Boolean(profile?.location?.trim()),
    Boolean(profile?.dateOfBirth?.trim()),
    Boolean(profile?.portfolioUrl?.trim()),
    Boolean(profile?.linkedinUrl?.trim()),
    Boolean(profile?.githubUrl?.trim()),
    Boolean(profile?.about?.trim()),
  ];
  const filled = fields.filter(Boolean).length;
  return Math.round((filled / fields.length) * 100);
}

export const CandidateProfilePage = ({
  profile,
}: CandidateProfilePageProps) => {
  const isPropMode = profile !== undefined;
  const authUser = useAppSelector((state) => state.auth.user);
  const {
    profile: storeProfile,
    unavailable,
    loading,
    saving,
    error,
    saveError,
    fieldErrors,
    timelineFieldErrors,
    successMessage,
    retryFetch,
    saveProfile,
    saveSkills,
    saveExperience,
    deleteExperience,
    saveEducation,
    deleteEducation,
    clearError,
    clearSaveError,
    clearSuccess,
  } = useCandidateProfile({ skipInitialFetch: isPropMode });

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [timelineModal, setTimelineModal] = useState<{
    mode: TimelineModalMode;
    item: CandidateExperience | CandidateEducation | null;
  } | null>(null);
  const [skillInput, setSkillInput] = useState('');
  const [skillError, setSkillError] = useState<string | null>(null);
  const [draftProfileImageUrl, setDraftProfileImageUrl] = useState<
    string | null | undefined
  >(undefined);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [pendingCrop, setPendingCrop] = useState<{
    imageSrc: string;
    mimeType: string;
  } | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const profileData = isPropMode ? (profile ?? null) : storeProfile;
  const profileImageUrl =
    draftProfileImageUrl !== undefined
      ? draftProfileImageUrl
      : (profileData?.profileImageUrl ?? null);
  const hasCustomAvatar = Boolean(profileImageUrl && profileImageUrl.trim());
  const displayName = authUser?.name ?? profileData?.name ?? 'Candidate';
  const displayEmail = authUser?.email ?? profileData?.email ?? '';
  const completion = calculateCompletion(displayName, displayEmail, profileData);

  const handleFileSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const validationError = isValidImageFile(file);
    if (validationError) {
      setUploadError(validationError);
      return;
    }

    setUploadError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      setPendingCrop({
        imageSrc: reader.result,
        mimeType: file.type || 'image/png',
      });
    };
    reader.readAsDataURL(file);
  };

  const handleCropConfirm = (croppedDataUrl: string) => {
    setDraftProfileImageUrl(croppedDataUrl);
    setPendingCrop(null);
  };

  const handleSaveProfile = async (values: CandidateProfileFormValues) => {
    const ok = await saveProfile(values, profileData);
    if (ok) {
      setIsEditModalOpen(false);
    }
  };

  const skills = profileData?.skills ?? [];
  const experiences = profileData?.experiences ?? [];
  const educations = profileData?.educations ?? [];
  const primaryResume =
    (profileData?.resumes ?? []).find((resume) => resume.isCurrent) ?? null;

  const handleAddSkill = async () => {
    const trimmed = skillInput.trim();
    if (!trimmed) {
      setSkillError('Skill cannot be empty or whitespace only');
      return;
    }
    if (trimmed.length > SKILL_MAX_LENGTH) {
      setSkillError(`Skill must not exceed ${SKILL_MAX_LENGTH} characters`);
      return;
    }
    if (skills.length >= SKILLS_MAX_COUNT) {
      setSkillError(`You can add at most ${SKILLS_MAX_COUNT} skills`);
      return;
    }
    if (skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setSkillError(`"${trimmed}" is already added`);
      return;
    }

    setSkillError(null);
    const ok = await saveSkills([...skills, trimmed], profileData);
    if (ok) {
      setSkillInput('');
    }
  };

  const handleRemoveSkill = async (skillToRemove: string) => {
    setSkillError(null);
    const nextSkills = skills.filter((s) => s !== skillToRemove);
    await saveSkills(nextSkills, profileData);
  };

  const handleSaveTimeline = async (values: TimelineModalSubmitValues) => {
    if (!timelineModal) return;

    if (timelineModal.mode === 'experience') {
      const ok = await saveExperience(
        {
          companyName: values.primary,
          jobRole: values.secondary,
          startDate: values.startDate,
          endDate: values.endDate,
          isCurrent: values.isCurrent,
        },
        timelineModal.item?.id,
      );
      if (ok) setTimelineModal(null);
      return;
    }

    const ok = await saveEducation(
      {
        institute: values.primary,
        course: values.secondary,
        startDate: values.startDate,
        endDate: values.endDate,
        isCurrent: values.isCurrent,
      },
      timelineModal.item?.id,
    );
    if (ok) setTimelineModal(null);
  };

  if (unavailable && !isPropMode) {
    return (
      <div className="min-h-screen bg-[#f6f7fc] p-4 sm:p-8">
        <div className="mx-auto max-w-6xl rounded-2xl border border-[#e6eaf3] bg-[#ffffff] p-8">
          <p role="alert" className="text-sm font-medium text-[#101b35]">
            {error ??
              'Unable to load candidate profile. Please check your connection and try again.'}
          </p>
          <div className="mt-4">
            <Button
              type="button"
              variant="purple"
              size="sm"
              onClick={retryFetch}
            >
              Retry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (loading && !profileData && !isPropMode) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading candidate profile"
        className="min-h-screen bg-[#f6f7fc] p-4 sm:p-8"
      >
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-[340px_1fr]">
          <div className="h-96 animate-pulse rounded-2xl border border-[#e6eaf3] bg-[#ffffff]" />
          <div className="h-52 animate-pulse rounded-2xl border border-[#e6eaf3] bg-[#ffffff]" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f7fc] p-4 text-[#101b35] sm:p-8">
      <input
        ref={avatarInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,image/png,image/jpeg"
        aria-label="Upload profile photo"
        className="hidden"
        onChange={handleFileSelected}
      />

      <div className="mx-auto max-w-6xl space-y-5">
        {error && (
          <Alert type="error" title={error} dismissible onClose={clearError} />
        )}

        {successMessage && (
          <Alert
            type="success"
            title={successMessage}
            dismissible
            onClose={clearSuccess}
          />
        )}

        {uploadError && (
          <div
            role="alert"
            className="flex items-center justify-between rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-sm text-[#b91c1c]"
          >
            <span>{uploadError}</span>
            <button
              type="button"
              onClick={() => setUploadError(null)}
              aria-label="Dismiss upload error"
              className="rounded-md p-1 text-[#b91c1c] hover:bg-[#fee2e2]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#101b35] sm:text-2xl">
              Profile
            </h1>
            <p className="mt-1 text-xs text-[#6b7280] sm:text-sm">
              A complete profile helps employers understand your strengths.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center rounded-full bg-[#e6f7f2] px-3 py-1 text-xs font-semibold tracking-wide text-[#0f766e]">
              {completion}% COMPLETE
            </span>
            <button
              type="button"
              onClick={() => setIsEditModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#e6eaf3] bg-[#ffffff] px-4 py-2 text-xs font-semibold text-[#5b46f6] shadow-xs transition-colors hover:border-[#5b46f6] hover:bg-[#faf9ff]"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit profile</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[340px_1fr]">
          <aside className="rounded-2xl border border-[#e6eaf3] bg-[#ffffff] p-6 shadow-xs">
            <div className="flex items-center gap-4">
              <div className="group/avatar relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#eceaff] text-2xl font-bold text-[#5b46f6]">
                {hasCustomAvatar ? (
                  <>
                    <img
                      src={profileImageUrl ?? ''}
                      alt={`${displayName} profile`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label="Delete profile photo"
                      onClick={() => setDraftProfileImageUrl(null)}
                      className="absolute right-1 top-1 z-20 flex h-6 w-6 items-center justify-center rounded-full bg-[#ffffff]/95 text-[#dc2626] opacity-0 shadow-sm transition-all duration-150 hover:bg-[#ffffff] group-hover/avatar:opacity-100 focus-visible:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </>
                ) : (
                  <span>{getInitials(displayName)}</span>
                )}

                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="absolute inset-0 z-10 flex cursor-pointer flex-col items-center justify-center gap-1 bg-[#d1d5db]/75 px-1 text-center text-[11px] font-medium text-[#101b35] opacity-0 transition-opacity duration-150 group-hover/avatar:opacity-100 focus-visible:opacity-100"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>{hasCustomAvatar ? 'Edit photo' : 'Add photo'}</span>
                </button>
              </div>

              <div className="min-w-0">
                <h1 className="truncate text-lg font-bold text-[#101b35]">
                  {displayName}
                </h1>
                {profileData?.headline && (
                  <p className="mt-0.5 text-xs text-[#6b7280]">
                    {profileData.headline}
                  </p>
                )}
              </div>
            </div>

            <dl className="mt-6 space-y-4 border-t border-[#eef1f7] pt-5 text-sm">
              <div>
                <dt className="text-xs text-[#6b7280]">Email</dt>
                <dd className="mt-0.5 break-all font-medium text-[#101b35]">
                  {displayEmail || (
                    <span className="font-normal text-[#94a3b8]">
                      Not provided
                    </span>
                  )}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-[#6b7280]">Phone</dt>
                <dd className="mt-0.5 font-medium text-[#101b35]">
                  {profileData?.phone || (
                    <span className="font-normal text-[#94a3b8]">
                      Not provided
                    </span>
                  )}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-[#6b7280]">Location</dt>
                <dd className="mt-0.5 font-medium text-[#101b35]">
                  {profileData?.location || (
                    <span className="font-normal text-[#94a3b8]">
                      Not provided
                    </span>
                  )}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-[#6b7280]">Date of birth</dt>
                <dd className="mt-0.5 font-medium text-[#101b35]">
                  {formatDisplayDate(profileData?.dateOfBirth) || (
                    <span className="font-normal text-[#94a3b8]">
                      Not provided
                    </span>
                  )}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-[#6b7280]">Portfolio</dt>
                <dd className="mt-0.5 break-all font-medium text-[#101b35]">
                  {profileData?.portfolioUrl ? (
                    <a
                      href={profileData.portfolioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#5b46f6] hover:underline"
                    >
                      {profileData.portfolioUrl}
                    </a>
                  ) : (
                    <span className="font-normal text-[#94a3b8]">
                      Not provided
                    </span>
                  )}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-[#6b7280]">LinkedIn</dt>
                <dd className="mt-0.5 break-all font-medium text-[#101b35]">
                  {profileData?.linkedinUrl ? (
                    <a
                      href={profileData.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#5b46f6] hover:underline"
                    >
                      {profileData.linkedinUrl}
                    </a>
                  ) : (
                    <span className="font-normal text-[#94a3b8]">
                      Not provided
                    </span>
                  )}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-[#6b7280]">GitHub</dt>
                <dd className="mt-0.5 break-all font-medium text-[#101b35]">
                  {profileData?.githubUrl ? (
                    <a
                      href={profileData.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#5b46f6] hover:underline"
                    >
                      {profileData.githubUrl}
                    </a>
                  ) : (
                    <span className="font-normal text-[#94a3b8]">
                      Not provided
                    </span>
                  )}
                </dd>
              </div>
            </dl>

            <div className="mt-6 border-t border-[#eef1f7] pt-5">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#6b7280]">
                <span>PROFILE COMPLETION</span>
                <span>{completion}%</span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#eef1f7]">
                <div
                  className="h-full rounded-full bg-[#5b46f6] transition-all duration-300"
                  style={{ width: `${completion}%` }}
                />
              </div>
            </div>
          </aside>

          <div className="space-y-6">
            <section className="rounded-2xl border border-[#e6eaf3] bg-[#ffffff] p-6 shadow-xs sm:p-8">
              <h2 className="text-base font-bold text-[#101b35]">About me</h2>
              {profileData?.about ? (
                <p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#4b5563]">
                  {profileData.about}
                </p>
              ) : (
                <p className="mt-3 text-sm text-[#94a3b8]">
                  No bio added yet. Click Edit profile to add a short introduction.
                </p>
              )}

              <div className="mt-5 border-t border-[#eef1f7] pt-5">
                {primaryResume ? (
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#f3f0ff] px-4 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#ffffff] text-[#5b46f6] shadow-xs">
                        <FileText className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#101b35]">
                          {primaryResume.fileName}
                        </p>
                        <p className="mt-0.5 text-xs text-[#6b7280]">
                          {formatFileSize(primaryResume.fileSize)}
                          {formatUploadedDate(primaryResume.uploadedAt)
                            ? ` · Uploaded on ${formatUploadedDate(primaryResume.uploadedAt)}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#e6eaf3] bg-[#ffffff] px-3.5 py-2 text-xs font-semibold text-[#5b46f6] shadow-xs transition-colors hover:border-[#5b46f6] hover:bg-[#faf9ff]"
                    >
                      <span>More details</span>
                      <span aria-hidden="true">&rarr;</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#cbd5e1] bg-[#f8f9fc] px-4 py-3.5">
                    <p className="text-xs text-[#6b7280]">
                      No primary resume uploaded yet.
                    </p>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#5b46f6] px-3.5 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#4c38e8]"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add resume</span>
                    </button>
                  </div>
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-[#e6eaf3] bg-[#ffffff] p-6 shadow-xs sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-base font-bold text-[#101b35]">
                  Experience
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    clearSaveError();
                    setTimelineModal({ mode: 'experience', item: null });
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#5b46f6] hover:text-[#4c38e8]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add experience</span>
                </button>
              </div>

              {experiences.length > 0 ? (
                <ul className="relative mt-5 space-y-5">
                  {experiences.length > 1 && (
                    <span
                      className="absolute bottom-2 left-[3px] top-2 w-0.5 bg-[#e6eaf3]"
                      aria-hidden="true"
                    />
                  )}
                  {experiences.map((exp) => (
                    <li
                      key={exp.id}
                      className="relative flex items-start justify-between gap-4 pl-5"
                    >
                      <span
                        className="absolute left-0 top-1.5 h-2 w-2 rounded-full bg-[#5b46f6]"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#101b35]">
                          {exp.jobRole}
                        </p>
                        <p className="mt-0.5 text-xs font-medium text-[#4b5563]">
                          {exp.companyName}
                        </p>
                        <p className="mt-1 text-xs text-[#6b7280]">
                          {formatTimelinePeriod(
                            exp.startDate,
                            exp.endDate,
                            exp.isCurrent,
                          )}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Edit experience ${exp.jobRole}`}
                          onClick={() => {
                            clearSaveError();
                            setTimelineModal({ mode: 'experience', item: exp });
                          }}
                          className="rounded-lg p-1.5 text-[#6b7280] hover:bg-[#f1f5f9] hover:text-[#5b46f6]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete experience ${exp.jobRole}`}
                          disabled={saving}
                          onClick={() => void deleteExperience(exp.id)}
                          className="rounded-lg p-1.5 text-[#6b7280] hover:bg-[#fef2f2] hover:text-[#dc2626] disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-[#94a3b8]">
                  No experience added yet. Click + Add experience to share your work history.
                </p>
              )}
            </section>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <section className="rounded-2xl border border-[#e6eaf3] bg-[#ffffff] p-6 shadow-xs">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-base font-bold text-[#101b35]">
                    Education
                  </h2>
                  <button
                    type="button"
                    aria-label="Add education"
                    onClick={() => {
                      clearSaveError();
                      setTimelineModal({ mode: 'education', item: null });
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#5b46f6] hover:text-[#4c38e8]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>

                {educations.length > 0 ? (
                  <ul className="mt-4 space-y-4">
                    {educations.map((edu) => (
                      <li
                        key={edu.id}
                        className="flex items-start justify-between gap-3 border-b border-[#eef1f7] pb-3 last:border-b-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#101b35]">
                            {edu.course}
                          </p>
                          <p className="mt-0.5 text-xs text-[#4b5563]">
                            {edu.institute}
                          </p>
                          <p className="mt-1 text-xs text-[#6b7280]">
                            {formatTimelinePeriod(
                              edu.startDate,
                              edu.endDate,
                              edu.isCurrent,
                            )}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Edit education ${edu.course}`}
                            onClick={() => {
                              clearSaveError();
                              setTimelineModal({ mode: 'education', item: edu });
                            }}
                            className="rounded-lg p-1.5 text-[#6b7280] hover:bg-[#f1f5f9] hover:text-[#5b46f6]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete education ${edu.course}`}
                            disabled={saving}
                            onClick={() => void deleteEducation(edu.id)}
                            className="rounded-lg p-1.5 text-[#6b7280] hover:bg-[#fef2f2] hover:text-[#dc2626] disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-[#94a3b8]">
                    No education added yet.
                  </p>
                )}
              </section>

              <section className="rounded-2xl border border-[#e6eaf3] bg-[#ffffff] p-6 shadow-xs">
                <h2 className="text-base font-bold text-[#101b35]">
                  Top skills
                </h2>

                <div className="mt-3 flex items-center gap-2">
                  <input
                    type="text"
                    aria-label="Add skill"
                    maxLength={SKILL_MAX_LENGTH}
                    value={skillInput}
                    onChange={(e) => {
                      setSkillInput(e.target.value);
                      if (skillError) setSkillError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void handleAddSkill();
                      }
                    }}
                    placeholder="e.g. TypeScript"
                    className="min-w-0 flex-1 rounded-xl border border-[#cbd5e1] bg-[#ffffff] px-3 py-2 text-xs text-[#101b35] placeholder:text-[#94a3b8] outline-none focus:border-[#5b46f6]"
                  />
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleAddSkill()}
                    className="shrink-0 rounded-xl bg-[#5b46f6] px-3.5 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#4c38e8] disabled:opacity-60"
                  >
                    Add
                  </button>
                </div>

                {(skillError || fieldErrors.skills) && (
                  <p
                    role="alert"
                    className="mt-1.5 text-xs font-medium text-[#dc2626]"
                  >
                    {skillError ?? fieldErrors.skills}
                  </p>
                )}

                {skills.length > 0 ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {skills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#efedff] px-3 py-1 text-xs font-medium text-[#5b46f6]"
                      >
                        <span>{skill}</span>
                        <button
                          type="button"
                          aria-label={`Remove skill ${skill}`}
                          disabled={saving}
                          onClick={() => void handleRemoveSkill(skill)}
                          className="rounded-full p-0.5 text-[#5b46f6] hover:bg-[#dcd6fe] disabled:opacity-50"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-[#94a3b8]">
                    No skills added yet.
                  </p>
                )}
              </section>
            </div>
          </div>
        </div>
      </div>

      <ImageCropModal
        isOpen={Boolean(pendingCrop)}
        imageSrc={pendingCrop?.imageSrc ?? ''}
        shape="square"
        mimeType={pendingCrop?.mimeType}
        onCancel={() => setPendingCrop(null)}
        onConfirm={handleCropConfirm}
      />

      {isEditModalOpen && (
        <CandidateProfileModal
          isOpen={isEditModalOpen}
          initialName={authUser?.name ?? profileData?.name ?? ''}
          initialProfile={profileData}
          saving={saving}
          fieldErrors={fieldErrors}
          onClose={() => {
            clearSaveError();
            setIsEditModalOpen(false);
          }}
          onSave={handleSaveProfile}
        />
      )}

      {timelineModal && (
        <CandidateTimelineModal
          isOpen={Boolean(timelineModal)}
          mode={timelineModal.mode}
          initialItem={timelineModal.item}
          saving={saving}
          apiError={saveError}
          fieldErrors={timelineFieldErrors}
          onClose={() => {
            clearSaveError();
            setTimelineModal(null);
          }}
          onSave={handleSaveTimeline}
        />
      )}
    </div>
  );
};
