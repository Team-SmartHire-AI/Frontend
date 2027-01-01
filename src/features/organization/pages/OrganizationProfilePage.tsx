import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  Building2,
  Camera,
  ExternalLink,
  Globe,
  MapPin,
  Pencil,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Alert, Button } from '../../../components/ui';
import { sanitizeRichTextHtml } from '../../../utils/richText';
import { ImageCropModal } from '../components/ImageCropModal';
import type { CropShape } from '../components/ImageCropModal';
import { OrganizationProfileModal } from '../components/OrganizationProfileModal';
import { useOrganizationProfile } from '../hooks/useOrganizationProfile';
import type {
  OrganizationProfile,
  OrganizationProfileFormValues,
} from '../types/organization.types';

type ImageUploadTarget = 'banner' | 'avatar';

interface OrganizationProfilePageProps {
  profile?: OrganizationProfile | null;
}

interface PendingCrop {
  target: ImageUploadTarget;
  imageSrc: string;
  mimeType: string;
}

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg']);
const ALLOWED_EXTENSIONS = /\.(png|jpe?g)$/i;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'OR';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function isValidImageFile(file: File): string | null {
  const hasValidType =
    ALLOWED_MIME_TYPES.has(file.type.toLowerCase()) ||
    ALLOWED_EXTENSIONS.test(file.name);

  if (!hasValidType) {
    return 'Please upload a PNG, JPG, or JPEG image.';
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image size must be 2 MB or less.';
  }

  return null;
}

export const OrganizationProfilePage = ({
  profile,
}: OrganizationProfilePageProps) => {
  const isPropMode = profile !== undefined;
  const {
    profile: storeProfile,
    unavailable,
    loading,
    saving,
    error,
    fieldErrors,
    successMessage,
    retryFetch,
    saveProfile,
    clearError,
    clearSaveError,
    clearSuccess,
  } = useOrganizationProfile({ skipInitialFetch: isPropMode });

  const [draftImages, setDraftImages] = useState<{
    bannerUrl?: string | null;
    logoUrl?: string | null;
  }>({});
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [pendingCrop, setPendingCrop] = useState<PendingCrop | null>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const bannerInputRef = useRef<HTMLInputElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const profileData = isPropMode ? (profile ?? null) : storeProfile;
  const bannerUrl =
    draftImages.bannerUrl !== undefined
      ? draftImages.bannerUrl
      : (profileData?.bannerUrl ?? null);
  const logoUrl =
    draftImages.logoUrl !== undefined
      ? draftImages.logoUrl
      : (profileData?.logoUrl ?? null);

  const hasCustomBanner = Boolean(bannerUrl && bannerUrl.trim());
  const hasCustomAvatar = Boolean(logoUrl && logoUrl.trim());

  const handleFileSelected = (
    target: ImageUploadTarget,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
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
        target,
        imageSrc: reader.result,
        mimeType: file.type || 'image/png',
      });
    };
    reader.readAsDataURL(file);
  };

  const applyImageUpdate = (
    target: ImageUploadTarget,
    nextUrl: string | null,
  ) => {
    setDraftImages((prev) => ({
      ...prev,
      ...(target === 'banner' ? { bannerUrl: nextUrl } : { logoUrl: nextUrl }),
    }));
  };

  const handleCropConfirm = (croppedDataUrl: string) => {
    if (!pendingCrop) return;
    const target = pendingCrop.target;
    setPendingCrop(null);
    applyImageUpdate(target, croppedDataUrl);
  };

  const handleSaveProfile = async (values: OrganizationProfileFormValues) => {
    const ok = await saveProfile(values, profileData);
    if (ok) {
      setIsProfileModalOpen(false);
    }
  };

  if (unavailable && !isPropMode) {
    return (
      <div className="mx-auto w-full max-w-6xl rounded-2xl border border-[#e6eaf3] bg-[#ffffff] p-8">
        <p role="alert" className="text-sm font-medium text-[#101b35]">
          {error ??
            'Unable to load organization profile. Please check your connection and try again.'}
        </p>
        <div className="mt-4">
          <Button type="button" variant="purple" size="sm" onClick={retryFetch}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  if (loading && !profileData && !isPropMode) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading organization profile"
        className="mx-auto w-full max-w-6xl overflow-hidden rounded-2xl border border-[#e6eaf3] bg-[#ffffff] shadow-xs"
      >
        <div className="h-36 w-full animate-pulse bg-[#e5e9f0] sm:h-44" />
        <div className="space-y-4 px-6 pb-8 pt-6 sm:px-8">
          <div className="h-6 w-48 animate-pulse rounded-lg bg-[#e5e9f0]" />
          <div className="h-4 w-80 animate-pulse rounded-lg bg-[#eef1f7]" />
          <div className="h-24 w-full animate-pulse rounded-xl bg-[#f6f7fc]" />
        </div>
      </div>
    );
  }

  const cropShape: CropShape =
    pendingCrop?.target === 'avatar' ? 'square' : 'rectangle';

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <input
        ref={bannerInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,image/png,image/jpeg"
        aria-label="Upload cover image"
        className="hidden"
        onChange={(event) => handleFileSelected('banner', event)}
      />
      <input
        ref={avatarInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,image/png,image/jpeg"
        aria-label="Upload profile photo"
        className="hidden"
        onChange={(event) => handleFileSelected('avatar', event)}
      />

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

      <section className="overflow-hidden rounded-2xl border border-[#e6eaf3] bg-[#ffffff] shadow-xs">
        <div
          data-testid="organization-banner"
          className="group/banner relative h-36 w-full overflow-hidden bg-gradient-to-r from-[#d5dbe5] via-[#e5e9f0] to-[#cbd3e0] sm:h-44"
        >
          {hasCustomBanner ? (
            <>
              <img
                src={bannerUrl ?? ''}
                alt={`${profileData?.name ?? 'Organization'} banner`}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                aria-label="Delete cover image"
                onClick={() => {
                  applyImageUpdate('banner', null);
                }}
                className="absolute right-4 top-4 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#ffffff]/90 text-[#dc2626] opacity-0 shadow-sm transition-all duration-150 hover:bg-[#ffffff] group-hover/banner:opacity-100 focus-visible:opacity-100"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          ) : (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden"
            >
              <div className="absolute -left-16 -bottom-20 h-60 w-60 rounded-full bg-[#ffffff]/35 blur-2xl" />
              <div className="absolute right-10 -top-12 h-56 w-56 rounded-full bg-[#94a3b8]/20 blur-xl" />
              <div className="absolute -right-12 -top-16 h-64 w-64 rounded-full border border-[#64748b]/15" />
              <div className="absolute right-16 -top-8 h-48 w-48 rounded-full border border-[#64748b]/15" />
              <div className="absolute right-40 bottom-4 h-24 w-24 rounded-full border border-[#ffffff]/45" />
            </div>
          )}

          <button
            type="button"
            onClick={() => bannerInputRef.current?.click()}
            className="absolute inset-0 z-10 flex cursor-pointer items-center justify-center gap-2 bg-[#e5e7eb]/70 text-sm font-medium text-[#101b35] opacity-0 transition-opacity duration-150 group-hover/banner:opacity-100 focus-visible:opacity-100"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>
              {hasCustomBanner ? 'Edit cover image' : 'Add cover image'}
            </span>
          </button>
        </div>

        <div className="px-6 pb-6 pt-0 sm:px-8">
          <div className="-mt-12 flex flex-col gap-4 sm:-mt-14 sm:flex-row sm:items-end">
            <div className="group/avatar relative z-10 flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-[#ffffff] bg-[#e6f7f2] text-3xl font-bold text-[#0f766e] shadow-sm sm:h-28 sm:w-28">
              {hasCustomAvatar ? (
                <>
                  <img
                    src={logoUrl ?? ''}
                    alt={`${profileData?.name ?? 'Organization'} logo`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    aria-label="Delete profile photo"
                    onClick={() => {
                      applyImageUpdate('avatar', null);
                    }}
                    className="absolute right-1.5 top-1.5 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-[#ffffff]/95 text-[#dc2626] opacity-0 shadow-sm transition-all duration-150 hover:bg-[#ffffff] group-hover/avatar:opacity-100 focus-visible:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </>
              ) : profileData ? (
                <span>{getInitials(profileData.name)}</span>
              ) : (
                <Building2 className="h-10 w-10" aria-hidden="true" />
              )}

              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                className="absolute inset-0 z-10 flex cursor-pointer flex-col items-center justify-center gap-1 bg-[#d1d5db]/75 px-1 text-center text-xs font-medium text-[#101b35] opacity-0 transition-opacity duration-150 group-hover/avatar:opacity-100 focus-visible:opacity-100"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>{hasCustomAvatar ? 'Edit photo' : 'Add photo'}</span>
              </button>
            </div>

            {profileData ? (
              <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:pb-1">
                <div className="min-w-0">
                  <h1 className="text-2xl font-bold tracking-tight text-[#101b35]">
                    {profileData.name}
                  </h1>
                  <p className="mt-1 text-sm text-[#6b7280]">
                    {profileData.shortDescription}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsProfileModalOpen(true)}
                  className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-[#cbd5e1] bg-[#ffffff] px-3.5 py-2 text-xs font-semibold text-[#101b35] transition-colors hover:border-[#5b46f6] hover:text-[#5b46f6] sm:self-auto"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit profile</span>
                </button>
              </div>
            ) : (
              <div className="min-w-0 flex-1 sm:pb-1">
                <h1 className="text-2xl font-bold tracking-tight text-[#101b35]">
                  Organization profile
                </h1>
                <p className="mt-1 text-sm text-[#6b7280]">
                  Complete your company profile so candidates can learn about
                  your organization.
                </p>
              </div>
            )}
          </div>

          {profileData ? (
            <>
              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#eef1f7] pt-5 text-sm text-[#4b5563]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin
                    className="h-4 w-4 text-[#6b7280]"
                    aria-hidden="true"
                  />
                  <span>{profileData.location}</span>
                </span>

                <span
                  className="hidden text-[#cbd5e1] sm:inline"
                  aria-hidden="true"
                >
                  •
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <Building2
                    className="h-4 w-4 text-[#6b7280]"
                    aria-hidden="true"
                  />
                  <span>{profileData.industry}</span>
                </span>

                {profileData.employeeCount != null && (
                  <>
                    <span
                      className="hidden text-[#cbd5e1] sm:inline"
                      aria-hidden="true"
                    >
                      •
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users
                        className="h-4 w-4 text-[#6b7280]"
                        aria-hidden="true"
                      />
                      <span>
                        {profileData.employeeCount}{' '}
                        {profileData.employeeCount === 1
                          ? 'employee'
                          : 'employees'}
                      </span>
                    </span>
                  </>
                )}

                {profileData.websiteUrl && (
                  <>
                    <span
                      className="hidden text-[#cbd5e1] sm:inline"
                      aria-hidden="true"
                    >
                      •
                    </span>
                    <a
                      href={profileData.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-medium text-[#5b46f6] transition-colors hover:text-[#4338ca]"
                    >
                      <Globe className="h-4 w-4" aria-hidden="true" />
                      <span>Website</span>
                      <ExternalLink
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                    </a>
                  </>
                )}
              </div>

              {profileData.tags.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {profileData.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center rounded-lg border border-[#e6eaf3] bg-[#f8f9fc] px-3 py-1 text-xs font-medium text-[#4b5563]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-6 border-t border-[#eef1f7] pt-6">
                <h2 className="text-base font-semibold text-[#101b35]">
                  About {profileData.name}
                </h2>
                <div
                  className="smarthire-rte-content mt-3 text-sm leading-7 text-[#4b5563]"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeRichTextHtml(profileData.about),
                  }}
                />
              </div>
            </>
          ) : (
            <div className="mt-6 border-t border-[#eef1f7] pt-8 pb-4">
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e2e8f0] bg-[#fafbfe] px-6 py-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#eef2ff] text-[#5b46f6]">
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-base font-semibold text-[#101b35]">
                  Set up your organization profile
                </h2>
                <p className="mt-1.5 max-w-md text-sm text-[#6b7280]">
                  Add your company name, description, location, industry, and
                  story to showcase your organization.
                </p>
                <button
                  type="button"
                  onClick={() => setIsProfileModalOpen(true)}
                  className="mt-5 rounded-xl bg-[#5b46f6] px-5 py-2.5 text-sm font-semibold text-[#ffffff] transition-colors hover:bg-[#4c38e6]"
                >
                  Set up profile
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <ImageCropModal
        isOpen={Boolean(pendingCrop)}
        imageSrc={pendingCrop?.imageSrc ?? ''}
        shape={cropShape}
        mimeType={pendingCrop?.mimeType}
        onCancel={() => setPendingCrop(null)}
        onConfirm={handleCropConfirm}
      />

      {isProfileModalOpen && (
        <OrganizationProfileModal
          isOpen={isProfileModalOpen}
          initialProfile={profileData}
          saving={saving}
          fieldErrors={fieldErrors}
          onClose={() => {
            clearSaveError();
            setIsProfileModalOpen(false);
          }}
          onSave={handleSaveProfile}
        />
      )}
    </div>
  );
};
