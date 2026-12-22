import { Controller } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { Alert, Button, Input } from '../../../components/ui';
import { ROUTES } from '../../../router/routes';
import {
  EMAIL_PATTERN,
  isBusinessEmail,
  PASSWORD_VALIDATION_RULES,
} from '../constants/authValidation';
import { useRecruiterRegister } from '../hooks/useRecruiterRegister';

export const RecruiterRegisterPage = () => {
  const {
    control,
    getValues,
    handleRegisterSubmit,
    loading,
    error,
    clearError,
  } = useRecruiterRegister();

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

      {/* Right Registration Form Panel */}
      <main className="lg:col-span-7 flex flex-col justify-between px-6 py-10 sm:px-12 lg:px-20 lg:py-12">
        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-[440px]">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-[#121f3d]">
                Create your company account
              </h2>
              <p className="mt-1.5 text-sm text-[#6e7787]">
                Set up your hiring workspace in a few simple steps.
              </p>
            </div>

            {error && (
              <div className="mt-6">
                <Alert
                  type="error"
                  title="Registration failed"
                  description={error}
                  dismissible
                  onClose={clearError}
                />
              </div>
            )}

            <form
              onSubmit={handleRegisterSubmit}
              noValidate
              className="mt-8 space-y-4"
            >
              <Controller
                name="companyName"
                control={control}
                rules={{
                  required: 'Company name is required',
                  validate: (value) =>
                    value.trim().length > 0 || 'Company name is required',
                }}
                render={({ field, fieldState }) => (
                  <Input
                    label="Company name"
                    type="text"
                    placeholder="Your organization"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    name={field.name}
                    errorMessage={fieldState.error?.message}
                    autoComplete="organization"
                    fullWidth
                  />
                )}
              />

              <Controller
                name="email"
                control={control}
                rules={{
                  required: 'Business email is required',
                  pattern: {
                    value: EMAIL_PATTERN,
                    message: 'Please enter a valid email address',
                  },
                  validate: (value) =>
                    isBusinessEmail(value) ||
                    'Please use a business email address (personal emails are not allowed)',
                }}
                render={({ field, fieldState }) => (
                  <Input
                    label="Email"
                    type="email"
                    placeholder="you@company.com"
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

              <Controller
                name="password"
                control={control}
                rules={PASSWORD_VALIDATION_RULES}
                render={({ field, fieldState }) => (
                  <Input
                    label="Password"
                    type="password"
                    placeholder="Create a strong password"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    name={field.name}
                    errorMessage={fieldState.error?.message}
                    autoComplete="new-password"
                    fullWidth
                  />
                )}
              />

              <Controller
                name="confirmPassword"
                control={control}
                rules={{
                  required: 'Confirm password is required',
                  validate: (value) =>
                    value === getValues('password') ||
                    'Passwords do not match',
                }}
                render={({ field, fieldState }) => (
                  <Input
                    label="Confirm password"
                    type="password"
                    placeholder="Re-enter password"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    name={field.name}
                    errorMessage={fieldState.error?.message}
                    autoComplete="new-password"
                    fullWidth
                  />
                )}
              />

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="purple"
                  size="md"
                  width="full"
                  loading={loading}
                >
                  Create company account
                </Button>
              </div>
            </form>

            <p className="mt-6 text-xs text-[#6e7787]">
              Already have a workspace?{' '}
              <Link
                to={ROUTES.LOGIN}
                className="font-medium text-[#6c5ce7] hover:text-[#5b4bc9] hover:underline"
              >
                Sign in
              </Link>
            </p>

            <p className="mt-6 text-xs text-[#6e7787]">
              Are you a candidate?{' '}
              <Link
                to={ROUTES.CANDIDATE_REGISTER}
                className="font-medium text-[#6c5ce7] hover:text-[#5b4bc9] hover:underline"
              >
                Register here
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
