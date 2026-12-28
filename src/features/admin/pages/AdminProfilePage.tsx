import { Controller } from 'react-hook-form';
import { Alert, Button, Input } from '../../../components/ui';
import { useAdminProfile } from '../hooks/useAdminProfile';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDate(dateIso?: string): string {
  if (!dateIso) return '—';
  const parsed = new Date(dateIso);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export const AdminProfilePage = () => {
  const {
    profile,
    verified,
    unavailable,
    loading,
    updating,
    error,
    successMessage,
    avatarPreview,
    control,
    handleProfileSubmit,
    handleAvatarChange,
    handleResetPassword,
    retryFetch,
    clearError,
    clearSuccess,
  } = useAdminProfile();

  if (unavailable) {
    return (
      <div className="rounded-2xl border border-[#e6eaf3] bg-[#ffffff] p-8">
        <p role="alert" className="text-sm font-medium text-[#101b35]">
          {error ??
            'Unable to verify administrator access. Check your connection and try again.'}
        </p>
        <div className="mt-4">
          <Button
            type="button"
            variant="purple"
            size="md"
            onClick={retryFetch}
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  if (loading || !verified || !profile) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-[#e6eaf3] bg-[#ffffff] p-8 text-sm text-[#64748b]"
      >
        Verifying administrator access…
      </div>
    );
  }

  const displayName = profile.name;
  const initials = getInitials(displayName);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#101b35]">
            Admin Profile
          </h2>
          <p className="text-sm text-[#64748b]">
            Manage your administrator details, contact information, and account security.
          </p>
        </div>

        <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[#e6f9f0] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#0d8a53]">
          <span className="h-2 w-2 rounded-full bg-[#0d8a53]" />
          {profile?.status ?? 'ACTIVE'} ACCOUNT
        </span>
      </div>

      {error && (
        <Alert
          type="error"
          title="Profile action failed"
          description={error}
          dismissible
          onClose={clearError}
        />
      )}

      {successMessage && (
        <Alert
          type="success"
          title="Changes saved"
          description={successMessage}
          dismissible
          onClose={clearSuccess}
        />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Profile Card + Password Reset Action */}
        <section className="flex flex-col justify-between rounded-2xl border border-[#e6eaf3] bg-[#ffffff] p-6 lg:col-span-5">
          <div className="flex flex-col items-center text-center">
            {avatarPreview ? (
              <img
                src={avatarPreview}
                alt={displayName}
                className="h-20 w-20 rounded-full border border-[#e6eaf3] object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#e8e5ff] text-xl font-bold text-[#5948ce]">
                {initials}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <h3 className="text-lg font-bold text-[#101b35]">
                {displayName}
              </h3>
              <span className="rounded-full bg-[#f0eeff] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#5948ce]">
                {profile?.role ?? 'ADMIN'}
              </span>
            </div>

            <p className="mt-1 text-sm text-[#64748b]">
              {profile?.email ?? '—'}
            </p>
            <p className="mt-1.5 text-xs text-[#94a3b8]">
              Member since {formatDate(profile?.createdAt)} · Last updated{' '}
              {formatDate(profile?.updatedAt)}
            </p>

            <label className="mt-4 inline-flex cursor-pointer items-center justify-center rounded-lg border border-[#dce1eb] bg-[#f8f9fc] px-4 py-2 text-xs font-semibold text-[#101b35] transition-colors hover:bg-[#eef1f8]">
              <span>Preview avatar</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="sr-only"
              />
            </label>
          </div>

          <div className="mt-6 border-t border-[#eef0f5] pt-5">
            <p className="mb-3 text-xs leading-relaxed text-[#64748b]">
              Resetting your password uses the verified email OTP recovery flow and revokes all active sessions.
            </p>
            <Button
              type="button"
              variant="red"
              size="md"
              width="full"
              onClick={handleResetPassword}
            >
              Reset password
            </Button>
          </div>
        </section>

        {/* Right Editable Personal & Contact Information Form */}
        <section className="rounded-2xl border border-[#e6eaf3] bg-[#ffffff] p-6 lg:col-span-7">
          <h3 className="text-base font-bold text-[#101b35]">
            Personal &amp; Contact Information
          </h3>
          <p className="mt-1 text-xs text-[#64748b]">
            Update your administrator display name. Your primary email is managed as your verified login identifier.
          </p>

          <form
            onSubmit={handleProfileSubmit}
            noValidate
            className="mt-6 space-y-5"
          >
            <Controller
              name="name"
              control={control}
              rules={{
                required: 'Admin name is required',
                maxLength: {
                  value: 255,
                  message: 'Admin name must not exceed 255 characters',
                },
                validate: {
                  notWhitespaceOnly: (value) =>
                    value.trim().length > 0 || 'Admin name is required',
                  minLength: (value) =>
                    value.trim().length >= 2 ||
                    'Admin name must be at least 2 characters',
                },
              }}
              render={({ field, fieldState }) => (
                <Input
                  label="Full name"
                  type="text"
                  placeholder="Enter your full name"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  name={field.name}
                  errorMessage={fieldState.error?.message}
                  fullWidth
                />
              )}
            />

            <Input
              label="Primary email (Contact)"
              type="email"
              value={profile?.email ?? ''}
              onChange={() => undefined}
              disabled
              fullWidth
            />


            <div className="flex justify-end border-t border-[#eef0f5] pt-4">
              <Button
                type="submit"
                variant="purple"
                size="md"
                loading={updating}
              >
                Save changes
              </Button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};
