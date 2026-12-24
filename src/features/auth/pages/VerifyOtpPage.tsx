import { useEffect, useRef, useState } from 'react';
import type { ClipboardEvent, FormEvent, KeyboardEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { Alert, Button } from '../../../components/ui';
import { ROUTES } from '../../../router/routes';
import { useOtpVerification } from '../hooks/useOtpVerification';

const OTP_LENGTH = 6;
const RESEND_SECONDS = 30;

const maskEmail = (email: string) => {
    const [user, domain] = email.split('@');
    if (!user || !domain) return email;
    const visible = user.slice(0, 2);
    const hidden = '*'.repeat(Math.max(user.length - 2, 0));
    return `${visible}${hidden}@${domain}`;
};

export const VerifyOtpPage = () => {
    const {
        email,
        loading,
        error,
        successMessage,
        handleVerify,
        handleResend: triggerResend,
        handleChangeEmail,
        clearError,
        clearSuccess,
    } = useOtpVerification();

    const [digits, setDigits] = useState<string[]>(
        Array(OTP_LENGTH).fill(''),
    );
    const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

    const code = digits.join('');
    const isComplete = code.length === OTP_LENGTH;
    const canResend = secondsLeft <= 0;

    useEffect(() => {
        if (secondsLeft <= 0) return;
        const timer = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
        return () => window.clearTimeout(timer);
    }, [secondsLeft]);

    if (!email) {
        return <Navigate to={ROUTES.REGISTER} replace />;
    }

    const focusInput = (index: number) => inputRefs.current[index]?.focus();

    const handleChange = (index: number, raw: string) => {
        const value = raw.replace(/\D/g, '').slice(-1);
        if (!value && raw !== '') return;

        const next = [...digits];
        next[index] = value;
        setDigits(next);
        clearError();

        if (value && index < OTP_LENGTH - 1) focusInput(index + 1);
    };

    const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Backspace' && !digits[index] && index > 0) {
            e.preventDefault();
            const next = [...digits];
            next[index - 1] = '';
            setDigits(next);
            focusInput(index - 1);
        }
        if (e.key === 'ArrowLeft' && index > 0) focusInput(index - 1);
        if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) focusInput(index + 1);
    };

    const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
        e.preventDefault();
        const pasted = e.clipboardData
            .getData('text')
            .replace(/\D/g, '')
            .slice(0, OTP_LENGTH);
        if (!pasted) return;

        const next = Array.from({ length: OTP_LENGTH }, (_, i) => pasted[i] ?? '');
        setDigits(next);
        clearError();
        focusInput(Math.min(pasted.length, OTP_LENGTH - 1));
    };

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!isComplete || loading) return;
        void handleVerify(code);
    };

    const handleResend = () => {
        if (!canResend || loading) return;
        setDigits(Array(OTP_LENGTH).fill(''));
        setSecondsLeft(RESEND_SECONDS);
        focusInput(0);
        triggerResend();
    };

    const timerLabel = `00:${String(secondsLeft).padStart(2, '0')}`;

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
                            One last step to get started.
                        </h1>
                        <p className="text-sm leading-relaxed text-[#b6c2d9]">
                            Verify your email to secure your account and unlock your smartHire
                            journey.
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

            {/* Right OTP Panel */}
            <main className="lg:col-span-7 flex flex-col justify-between px-6 py-10 sm:px-12 lg:px-20 lg:py-12">
                <div className="flex-1 flex items-center justify-center">
                    <div className="w-full max-w-[440px]">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6c5ce7]">
                            Account setup / Email verification
                        </p>
                        <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#121f3d]">
                            Verify your email
                        </h2>
                        <p className="mt-2 text-sm text-[#6e7787]">
                            We&apos;ve sent a 6-digit verification code to your email address.
                        </p>

                        {error && (
                            <div className="mt-6">
                                <Alert
                                    type="error"
                                    title="Verification failed"
                                    description={error}
                                    dismissible
                                    onClose={clearError}
                                />
                            </div>
                        )}

                        {successMessage && !error && (
                            <div className="mt-6">
                                <Alert
                                    type="success"
                                    title="Verification code sent"
                                    description={successMessage}
                                    dismissible
                                    onClose={clearSuccess}
                                />
                            </div>
                        )}

                        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-6">
                            <div>
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6e7787]">
                                    Code sent to
                                </p>
                                <p className="mt-1 text-sm font-medium text-[#121f3d]">
                                    {maskEmail(email)}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs text-[#6e7787]">
                                    Enter the 6-digit code below to confirm your email.
                                </p>

                                <div className="mt-3 flex gap-3" onPaste={handlePaste}>
                                    {digits.map((digit, index) => (
                                        <input
                                            key={index}
                                            ref={(el) => {
                                                inputRefs.current[index] = el;
                                            }}
                                            type="text"
                                            inputMode="numeric"
                                            autoComplete={index === 0 ? 'one-time-code' : 'off'}
                                            maxLength={1}
                                            value={digit}
                                            disabled={loading}
                                            aria-label={`Verification code digit ${index + 1}`}
                                            onChange={(e) => handleChange(index, e.target.value)}
                                            onKeyDown={(e) => handleKeyDown(index, e)}
                                            onFocus={(e) => e.currentTarget.select()}
                                            className={`h-14 w-14 rounded-xl border bg-[#ffffff] text-center text-xl font-semibold text-[#121f3d] outline-none transition
                        focus:border-[#6c5ce7] focus:ring-2 focus:ring-[#6c5ce7]/20
                        disabled:opacity-60
                        ${digit ? 'border-[#6c5ce7]' : 'border-[#dfe3ec]'}`}
                                        />
                                    ))}
                                </div>
                            </div>

                            <div className="flex items-center justify-between text-xs">
                                <span className="text-[#6e7787]">Didn&apos;t receive the code?</span>
                                {canResend ? (
                                    <button
                                        type="button"
                                        onClick={handleResend}
                                        disabled={loading}
                                        className="font-medium text-[#6c5ce7] hover:text-[#5b4bc9] hover:underline disabled:opacity-50"
                                    >
                                        Resend code
                                    </button>
                                ) : (
                                    <span className="font-medium text-[#6c5ce7]">
                                        Resend code in {timerLabel}
                                    </span>
                                )}
                            </div>

                            <Button
                                type="submit"
                                variant="purple"
                                size="md"
                                width="full"
                                loading={loading}
                                disabled={!isComplete}
                            >
                                Verify email
                            </Button>

                            <p className="text-center text-xs text-[#6e7787]">
                                Wrong email address?{' '}
                                <button
                                    type="button"
                                    onClick={handleChangeEmail}
                                    className="font-medium text-[#6c5ce7] hover:text-[#5b4bc9] hover:underline"
                                >
                                    Change email
                                </button>
                            </p>
                        </form>

                        <div className="mt-8 rounded-xl bg-[#f5f3ff] px-4 py-3 text-[11px] leading-relaxed text-[#6e7787]">
                            Your verification code expires in 10 minutes. Never share this code
                            with anyone.
                        </div>
                    </div>
                </div>

                <footer className="mt-10 text-center lg:text-left lg:pl-[calc(50%-220px)] text-[11px] text-[#a0a8b8]">
                    © 2026 smartHire. All rights reserved.
                </footer>
            </main>
        </div>
    );
};