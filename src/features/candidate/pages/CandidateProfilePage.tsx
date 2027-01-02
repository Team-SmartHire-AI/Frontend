import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Camera, Pencil, Trash2, X } from 'lucide-react';
import { Alert, Button, ImageCropModal } from '../../../components/ui';
import { useAppSelector } from '../../../store/hooks';
import { isValidImageFile } from '../../../utils/imageUpload';
import { CandidateProfileModal } from '../components/CandidateProfileModal';
import { useCandidateProfile } from '../hooks/useCandidateProfile';
import type {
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
    successMessage,
    retryFetch,
    saveProfile,
    clearError,
    clearSaveError,
    clearSuccess,
  } = useCandidateProfile({ skipInitialFetch: isPropMode });

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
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

        <div className="flex flex-wrap items-center justify-end gap-3">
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
          </section>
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
          apiError={saveError}
          fieldErrors={fieldErrors}
          onClose={() => {
            clearSaveError();
            setIsEditModalOpen(false);
          }}
          onSave={handleSaveProfile}
        />
      )}
    </div>
  );
};
