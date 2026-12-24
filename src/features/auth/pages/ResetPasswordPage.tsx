import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Input } from '../../../components/ui';
import { ROUTES } from '../../../router/routes';
import {
    PASSWORD_PATTERN,
    PASSWORD_POLICY_MESSAGE,
} from '../constants/authValidation';

const MIN_PASSWORD_LENGTH = 8;

interface ResetPasswordFormState {
    password: string;
    confirmPassword: string;
}

interface ResetPasswordErrors {
    password?: string;
    confirmPassword?: string;
}

const validate = (values: ResetPasswordFormState): ResetPasswordErrors => {
    const errors: ResetPasswordErrors = {};

    if (!values.password) {
        errors.password = 'New password is required';
    } else if (values.password.length < MIN_PASSWORD_LENGTH) {
        errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
    } else if (!PASSWORD_PATTERN.test(values.password)) {
        errors.password = PASSWORD_POLICY_MESSAGE;
    }

    if (!values.confirmPassword) {
        errors.confirmPassword = 'Please confirm your new password';
    } else if (values.confirmPassword !== values.password) {
        errors.confirmPassword = 'Passwords do not match';
    }

    return errors;
};

interface ResetPasswordPageProps {
    loading?: boolean;
    error?: string | null;
    onSubmit: (password: string) => void;
    onClearError?: () => void;
}

export const ResetPasswordPage = ({
    loading = false,
    error,
    onSubmit,
    onClearError,
}: ResetPasswordPageProps) => {
    const [values, setValues] = useState<ResetPasswordFormState>({
        password: '',
        confirmPassword: '',
    });
    const [errors, setErrors] = useState<ResetPasswordErrors>({});
    const [touched, setTouched] = useState<Record<keyof ResetPasswordFormState, boolean>>({
        password: false,
        confirmPassword: false,
    });

    const handleChange = (field: keyof ResetPasswordFormState, value: string) => {
        const next = { ...values, [field]: value };
        setValues(next);
        onClearError?.();

        if (touched[field]) {
            setErrors(validate(next));
        }
    };

    const handleBlur = (field: keyof ResetPasswordFormState) => {
        const nextTouched = { ...touched, [field]: true };
        setTouched(nextTouched);
        setErrors(validate(values));
    };

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setTouched({ password: true, confirmPassword: true });
        const validationErrors = validate(values);
        setErrors(validationErrors);

        if (Object.keys(validationErrors).length > 0 || loading) return;
        onSubmit(values.password);
    };

    return (
        <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#ffffff]">
            {/* Left Branding Panel */}
            <aside className="lg:col-span-5 bg-[#121f3d] text-[#ffffff] flex flex-col px-10 py-10 lg:px-14 lg:py-12">
                <div className="text-2xl font-bold tracking-tight">smartHire</div>

                <div className="mt-6">
                    <span className="inline-block rounded-full bg-[#1f2f57] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#b6c2d9]">
                        AI-powered career platform
                    </span>
                </div>

                <div className="flex-1 flex flex-col justify-center py-12">
                    <div className="max-w-md space-y-4">
                        <h1 className="text-3xl lg:text-[40px] font-bold leading-tight tracking-tight text-[#ffffff]">
                            Find work that moves you forward.
                        </h1>
                        <p className="text-sm leading-relaxed text-[#b6c2d9]">
                            One place to discover opportunities, prepare with confidence, and
                            manage every application.
                        </p>
                    </div>

                    <div className="mt-12 max-w-md rounded-2xl bg-[#1b2c52] p-4">
                        <div className="grid grid-cols-5 gap-3">
                            <div className="col-span-3 rounded-xl bg-[#121f3d] p-4">
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8b9bbd]">
                                    Your next role
                                </p>
                                <p className="mt-2 text-xl font-bold leading-tight">
                                    Product
                                    <br />
                                    Designer
                                </p>
                                <span className="mt-3 inline-block rounded-full bg-[#2dd4bf]/20 px-2.5 py-1 text-[10px] font-semibold text-[#5eead4]">
                                    98% MATCH
                                </span>
                            </div>

                            <div className="col-span-2 flex flex-col gap-3">
                                <div className="rounded-xl bg-[#ffffff] p-3 text-[#121f3d]">
                                    <p className="text-lg font-bold leading-none">12.4k</p>
                                    <p className="mt-1 text-[10px] text-[#6e7787]">Active roles</p>
                                </div>
                                <div className="flex-1 rounded-xl bg-[#ddd6fe] p-3 text-[#121f3d]">
                                    <p className="text-[10px] font-medium">Career momentum</p>
                                    <div className="mt-3 h-1.5 w-full rounded-full bg-[#c4b5fd]">
                                        <div className="h-1.5 w-3/5 rounded-full bg-[#6c5ce7]" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <p className="text-xs text-[#8b9bbd]">Trusted by ambitious candidates</p>
            </aside>

            {/* Right Form Panel */}
            <main className="lg:col-span-7 flex flex-col justify-between px-6 py-10 sm:px-12 lg:px-20 lg:py-12">
                <div className="flex-1 flex items-center justify-center">
                    <div className="w-full max-w-[440px]">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6c5ce7]">
                            Account security / Reset password
                        </p>
                        <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#121f3d]">
                            Create new password
                        </h2>
                        <p className="mt-2 text-sm text-[#6e7787]">
                            Your new password must be at least {MIN_PASSWORD_LENGTH} characters and
                            include a letter and a number.
                        </p>

                        {error && (
                            <div className="mt-6">
                                <Alert
                                    type="error"
                                    title="Couldn't reset password"
                                    description={error}
                                    dismissible
                                    onClose={onClearError}
                                />
                            </div>
                        )}

                        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
                            <Input
                                label="New password"
                                type="password"
                                placeholder="Enter a new password"
                                value={values.password}
                                onChange={(e) => handleChange('password', e.target.value)}
                                onBlur={() => handleBlur('password')}
                                name="password"
                                errorMessage={touched.password ? errors.password : undefined}
                                autoComplete="new-password"
                                fullWidth
                            />

                            <Input
                                label="Confirm password"
                                type="password"
                                placeholder="Re-enter your new password"
                                value={values.confirmPassword}
                                onChange={(e) => handleChange('confirmPassword', e.target.value)}
                                onBlur={() => handleBlur('confirmPassword')}
                                name="confirmPassword"
                                errorMessage={touched.confirmPassword ? errors.confirmPassword : undefined}
                                autoComplete="new-password"
                                fullWidth
                            />

                            <div className="border-t border-[#eef0f5] pt-4 space-y-4">
                                <Button
                                    type="submit"
                                    variant="purple"
                                    size="md"
                                    width="full"
                                    loading={loading}
                                >
                                    Reset password
                                </Button>

                                <p className="text-center text-xs text-[#6e7787]">
                                    Back to{' '}
                                    <Link
                                        to={ROUTES.LOGIN}
                                        className="font-medium text-[#6c5ce7] hover:text-[#5b4bc9] hover:underline"
                                    >
                                        Sign in
                                    </Link>
                                </p>
                            </div>
                        </form>
                    </div>
                </div>

                <footer className="mt-10 text-center lg:text-left lg:pl-[calc(50%-220px)] text-[11px] text-[#a0a8b8]">
                    © 2026 smartHire. All rights reserved.
                </footer>
            </main>
        </div>
    );
};