import { useState } from 'react';
import { Controller } from 'react-hook-form';
import { Link, useLocation } from 'react-router-dom';
import { Alert, Button, Input } from '../../../components/ui';
import { ROUTES } from '../../../router/routes';
import {
  EMAIL_PATTERN,
  PASSWORD_PATTERN,
  PASSWORD_POLICY_MESSAGE,
} from '../constants/authValidation';
import { useLogin } from '../hooks/useLogin';

const GoogleIcon = () => (
  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.13H1.03v3.14C3.04 21.14 7.21 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.03 14.02A7.18 7.18 0 0 1 4.65 12c0-.7.13-1.38.38-2.02V6.84H1.03A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.03 5.16l4-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.85c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.04 2.86 1.03 6.84l4 3.14C6.01 7.04 8.76 4.85 12 4.85Z"
    />
  </svg>
);

const GitHubIcon = () => (
  <svg
    className="h-4 w-4 shrink-0 fill-current"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
    />
  </svg>
);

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
  const { control, handleLoginSubmit, loading, error, isAuthenticated, user, clearError } =
    useLogin();

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#ffffff]">
      {/* Left Branding Panel */}
      <aside className="lg:col-span-5 bg-[#121f3d] text-[#ffffff] flex flex-col px-10 py-10 lg:px-14 lg:py-12">
        <div className="text-3xl font-bold tracking-tight">SmartHire</div>

        <div className="flex-1 flex flex-col items-center justify-center py-12">
          <div className="max-w-md space-y-4">
            <h1 className="text-xl lg:text-[34px] font-bold leading-tight tracking-tight text-[#ffffff]">
              Where Talent Meets Opportunity.
            </h1>

            <div className="space-y-1.5 text-sm leading-relaxed text-[#b6c2d9]">
              <p>A Smarter Way to Hire. A Better Way to Grow.</p>
              <p>
                Bringing great people and great opportunities together through
                intelligent hiring.
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Login Form Panel */}
      <main className="lg:col-span-7 flex flex-col justify-between px-6 py-10 sm:px-12 lg:px-20 lg:py-12">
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
                  rules={{
                    required: 'Password is required',
                    pattern: {
                      value: PASSWORD_PATTERN,
                      message: PASSWORD_POLICY_MESSAGE,
                    },
                  }
                  }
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

                <div className="grid grid-cols-2 gap-3">
                  <Button
                    type="button"
                    variant="neutral"
                    size="md"
                    width="full"
                    disabled={loading}
                  >
                    <span className="inline-flex items-center justify-center gap-2">
                      <GoogleIcon />
                      <span>Google</span>
                    </span>
                  </Button>

                  <Button
                    type="button"
                    variant="neutral"
                    size="md"
                    width="full"
                    disabled={loading}
                  >
                    <span className="inline-flex items-center justify-center gap-2">
                      <GitHubIcon />
                      <span>GitHub</span>
                    </span>
                  </Button>
                </div>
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
        </div >

        <footer className="mt-10 text-center lg:text-left lg:pl-[calc(50%-220px)] text-[11px] text-[#a0a8b8]">
          © 2026 smartHire. All rights reserved.
        </footer>
      </main >
    </div >
  );
};
