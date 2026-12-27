import { useState } from 'react';
import { Controller } from 'react-hook-form';
import { Link, useLocation } from 'react-router-dom';
import { Alert, Button, Input } from '../../../components/ui';
import { ROUTES } from '../../../router/routes';
import { AuthBrandingPanel, SocialAuthButtons } from '../common';
import {
  EMAIL_PATTERN,
  LOGIN_PASSWORD_VALIDATION_RULES,
} from '../constants/authValidation';
import { useLogin } from '../hooks/useLogin';

export const LoginPage = () => {
  const location = useLocation();
  const locationState = location.state as {
    verified?: boolean;
    registered?: boolean;
    passwordReset?: boolean;
  } | null;
  const [showStatusAlert, setShowStatusAlert] = useState(
    Boolean(
      locationState?.verified ||
      locationState?.registered ||
      locationState?.passwordReset,
    ),
  );
  const {
    control,
    handleLoginSubmit,
    loading,
    error,
    isAuthenticated,
    user,
    clearError,
  } = useLogin();

  return (
    <div className="min-h-screen grid grid-cols-1 md:grid-cols-12 bg-[#ffffff]">
      <AuthBrandingPanel />

      {/* Right Login Form Panel */}
      <main className="md:col-span-7 flex flex-col justify-between px-6 py-10 sm:px-12 lg:px-20 lg:py-12">
        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-[440px]">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-[#121f3d]">
                Welcome back
              </h2>
              <p className="mt-1.5 text-sm text-[#6e7787]">
                Sign in with your account to continue.
              </p>
            </div>

            {showStatusAlert && !isAuthenticated && (
              <div className="mt-6">
                <Alert
                  type="success"
                  title={
                    locationState?.passwordReset
                      ? 'Password updated'
                      : locationState?.verified
                        ? 'Email verified'
                        : 'Account created'
                  }
                  description={
                    locationState?.passwordReset
                      ? 'Your password has been reset. Sign in with your new password.'
                      : locationState?.verified
                        ? 'Your email has been verified. Sign in to continue.'
                        : 'Your account has been created. Sign in to continue.'
                  }
                  dismissible
                  onClose={() => setShowStatusAlert(false)}
                />
              </div>
            )}

            {isAuthenticated && user && (
              <div className="mt-6">
                <Alert
                  type="success"
                  title="Signed in"
                  description={`Welcome back, ${user.name} (${user.email}).`}
                />
              </div>
            )}

            {error && (
              <div className="mt-6">
                <Alert
                  type="error"
                  title="Sign in failed"
                  description={error}
                  dismissible
                  onClose={clearError}
                />
              </div>
            )}

            <form
              onSubmit={handleLoginSubmit}
              noValidate
              className="mt-8 space-y-5"
            >
              <Controller
                name="email"
                control={control}
                rules={{
                  required: 'Email is required',
                  pattern: {
                    value: EMAIL_PATTERN,
                    message: 'Please enter a valid email address',
                  },
                }}
                render={({ field, fieldState }) => (
                  <Input
                    label="Email"
                    type="email"
                    placeholder="you@example.com"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    name={field.name}
                    errorMessage={fieldState.error?.message}
                    autoComplete="email"
                    fullWidth
                  />
                )}
              />

              <div>
                <Controller
                  name="password"
                  control={control}
                  rules={LOGIN_PASSWORD_VALIDATION_RULES}
                  render={({ field, fieldState }) => (
                    <Input
                      label="Password"
                      type="password"
                      placeholder="Enter your password"
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      name={field.name}
                      errorMessage={fieldState.error?.message}
                      autoComplete="current-password"
                      fullWidth
                    />
                  )}
                />
                <div className="mt-2 flex justify-end">
                  <Link
                    to={ROUTES.FORGOT_PASSWORD}
                    className="text-xs font-medium text-[#6c5ce7] hover:text-[#5b4bc9] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
              </div>

              <div className="border-t border-[#eef0f5] pt-4 space-y-4">
                <p className="text-xs text-[#6e7787]">
                  Sign in to your workspace
                </p>

                <Button
                  type="submit"
                  variant="purple"
                  size="md"
                  width="full"
                  loading={loading}
                >
                  Sign in
                </Button>

                <SocialAuthButtons disabled={loading} />
              </div>
            </form>

            <p className="mt-8 text-xs text-[#6e7787]">
              New to SmartHire?{' '}
              <Link
                to={ROUTES.REGISTER}
                className="font-medium text-[#6c5ce7] hover:text-[#5b4bc9] hover:underline"
              >
                Create an account
              </Link>
            </p>
          </div>
        </div>

        <footer className="mt-10 text-center lg:text-left lg:pl-[calc(50%-220px)] text-[11px] text-[#a0a8b8]">
          © 2026 smartHire. All rights reserved.
        </footer>
      </main>
    </div>
  );
};
