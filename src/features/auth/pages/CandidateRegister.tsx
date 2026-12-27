import { Controller } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { Alert, Button, Input } from '../../../components/ui';
import { ROUTES } from '../../../router/routes';
import { SocialAuthButtons } from '../common';
import { useRegister } from '../hooks/useRegister';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

const handleTrimmedBlur = (
    value: string,
    onChange: (nextValue: string) => void,
    onBlur: () => void,
) => {
    const trimmed = value.trim();
    if (trimmed !== value) {
        onChange(trimmed);
    }
    onBlur();
};

export const CandidateRegister = () => {
    const {
        control,
        getValues,
        handleRegisterSubmit,
        loading,
        error,
        clearError,
    } = useRegister();

    return (
        <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#ffffff]">
            {/* Left Branding Panel */}
            <aside className="lg:col-span-5 bg-[#121f3d] text-[#ffffff] flex flex-col px-10 py-10 lg:px-14 lg:py-12">
                <div className="text-3xl font-bold tracking-tight">SmartHire</div>

                <div className="flex-1 flex flex-col justify-center py-12">
                    <div className="max-w-md space-y-4">
                        <div>
                            <span className="inline-flex items-center rounded-full bg-[#2a3a5e] px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#c9d3ea]">
                                AI-powered career platform
                            </span>
                        </div>
                        <h1 className="text-2xl lg:text-[34px] font-bold leading-tight tracking-tight text-[#ffffff]">
                            Your next chapter <br /> starts here.
                        </h1>
                        <p className="text-sm leading-relaxed text-[#b6c2d9]">
                            Create a profile, discover opportunities, and prepare with
                            AI-powered practice.
                        </p>
                    </div>
                </div>

                <p className="text-xs text-[#8b9bb8]">
                    Trusted by ambitious candidates
                </p>
            </aside>

            {/* Right Registration Form Panel */}
            <main className="lg:col-span-7 flex flex-col justify-between px-6 py-10 sm:px-12 lg:px-20 lg:py-12">
                <div className="flex-1 flex items-center justify-center">
                    <div className="w-full max-w-[440px]">
                        <div>
                            <h2 className="text-3xl font-bold tracking-tight text-[#121f3d]">
                                Create your account
                            </h2>
                            <p className="mt-1.5 text-sm text-[#6e7787]">
                                Join SmartHire and take control of your next career move.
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
                            className="mt-6 space-y-4"
                        >
                            <Controller
                                name="fullName"
                                control={control}
                                rules={{
                                    validate: (value) => {
                                        const trimmed = value.trim();
                                        if (!trimmed) {
                                            return 'Full name is required';
                                        }
                                        if (trimmed.length < 2) {
                                            return 'Name must be at least 2 characters';
                                        }
                                        return true;
                                    },
                                }}
                                render={({ field, fieldState }) => (
                                    <Input
                                        label="Full name"
                                        type="text"
                                        placeholder="Enter your full name"
                                        value={field.value}
                                        onChange={field.onChange}
                                        onBlur={() =>
                                            handleTrimmedBlur(
                                                field.value,
                                                field.onChange,
                                                field.onBlur,
                                            )
                                        }
                                        name={field.name}
                                        errorMessage={fieldState.error?.message}
                                        autoComplete="name"
                                        fullWidth
                                    />
                                )}
                            />

                            <Controller
                                name="email"
                                control={control}
                                rules={{
                                    validate: (value) => {
                                        const trimmed = value.trim();
                                        if (!trimmed) {
                                            return 'Email is required';
                                        }
                                        if (!EMAIL_PATTERN.test(trimmed)) {
                                            return 'Please enter a valid email address';
                                        }
                                        return true;
                                    },
                                }}
                                render={({ field, fieldState }) => (
                                    <Input
                                        label="Email address"
                                        type="email"
                                        placeholder="you@example.com"
                                        value={field.value}
                                        onChange={field.onChange}
                                        onBlur={() =>
                                            handleTrimmedBlur(
                                                field.value,
                                                field.onChange,
                                                field.onBlur,
                                            )
                                        }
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
                                rules={{
                                    required: 'Password is required',
                                    pattern: {
                                        value: PASSWORD_PATTERN,
                                        message:
                                            'Use at least 8 characters with a letter and a number',
                                    },
                                }}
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
                                    required: 'Please confirm your password',
                                    validate: (value) =>
                                        value === getValues('password') ||
                                        'Passwords do not match',
                                }}
                                render={({ field, fieldState }) => (
                                    <Input
                                        label="Confirm password"
                                        type="password"
                                        placeholder="Re-enter your password"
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
                                name="acceptTerms"
                                control={control}
                                rules={{
                                    validate: (value) =>
                                        value || 'You must accept the terms to continue',
                                }}
                                render={({ field, fieldState }) => (
                                    <div>
                                        <label className="flex items-start gap-2.5 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                name={field.name}
                                                checked={field.value}
                                                onChange={(e) => field.onChange(e.target.checked)}
                                                onBlur={field.onBlur}
                                                className="mt-0.5 h-4 w-4 rounded border-[#c9cfdb] accent-[#6c5ce7] cursor-pointer"
                                            />
                                            <span className="text-xs leading-relaxed text-[#6e7787]">
                                                I agree to the{' '}
                                                <a
                                                    href="/terms"
                                                    className="font-medium text-[#6c5ce7] hover:text-[#5b4bc9] hover:underline"
                                                >
                                                    Terms of Service
                                                </a>{' '}
                                                and{' '}
                                                <a
                                                    href="/privacy"
                                                    className="font-medium text-[#6c5ce7] hover:text-[#5b4bc9] hover:underline"
                                                >
                                                    Privacy Policy
                                                </a>
                                            </span>
                                        </label>
                                        {fieldState.error && (
                                            <p className="mt-1.5 text-xs font-medium text-[#d65b65]">
                                                {fieldState.error.message}
                                            </p>
                                        )}
                                    </div>
                                )}
                            />

                            <div className="border-t border-[#eef0f5] pt-4 space-y-4">
                                <Button
                                    type="submit"
                                    variant="purple"
                                    size="md"
                                    width="full"
                                    loading={loading}
                                >
                                    Create account
                                </Button>

                                <SocialAuthButtons disabled={loading} />
                            </div>
                        </form>

                        <p className="mt-8 text-xs text-[#6e7787]">
                            Already have an account?{' '}
                            <Link
                                to={ROUTES.LOGIN}
                                className="font-medium text-[#6c5ce7] hover:text-[#5b4bc9] hover:underline"
                            >
                                Sign in
                            </Link>
                        </p>

                        <p className="mt-2 text-xs text-[#6e7787]">
                            Register as an Organization?{' '}
                            <Link
                                to={ROUTES.RECRUITER_REGISTER}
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