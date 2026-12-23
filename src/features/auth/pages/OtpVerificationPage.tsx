import { Alert, Button } from '../../../components/ui';
import { useOtpVerification } from '../hooks/useOtpVerification';

export const OtpVerificationPage = () => {
  const {
    digits,
    inputRefs,
    maskedEmail,
    hasEmail,
    validationError,
    secondsLeft,
    formattedCountdown,
    loading,
    error,
    handleDigitChange,
    handleKeyDown,
    handlePaste,
    handleVerifySubmit,
    handleResendCode,
    handleChangeEmail,
    clearError,
  } = useOtpVerification();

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

      {/* Right OTP Verification Panel */}
      <main className="lg:col-span-7 flex flex-col justify-between px-6 py-10 sm:px-12 lg:px-20 lg:py-12">
        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-[440px]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6c5ce7]">
              ACCOUNT SETUP / EMAIL VERIFICATION
            </p>

            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#121f3d]">
              Verify your email
            </h2>
            <p className="mt-1.5 text-sm text-[#6e7787]">
              We&apos;ve sent a 6-digit verification code to your email address.
            </p>

            {hasEmail && (
              <div className="mt-6">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6e7787]">
                  CODE SENT TO
                </p>
                <p className="mt-1 text-sm font-semibold text-[#121f3d]">
                  {maskedEmail}
                </p>
              </div>
            )}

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

            <form
              onSubmit={handleVerifySubmit}
              noValidate
              className="mt-6 space-y-6"
            >
              <div>
                <p className="text-xs text-[#6e7787]">
                  Enter the 6-digit code below to confirm your email.
                </p>

                <div className="mt-3 grid grid-cols-6 gap-2.5 sm:gap-3">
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
                      aria-label={`Verification digit ${index + 1}`}
                      value={digit}
                      onChange={(e) => handleDigitChange(index, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(index, e)}
                      onPaste={handlePaste}
                      className={`h-13 w-full rounded-[8px] border text-center text-lg font-semibold text-[#1d3157] outline-none transition-all duration-150 ${validationError
                          ? 'border-[#d65b65] bg-[#fdf2f3] focus:ring-2 focus:ring-[#d65b65]'
                          : 'border-[#dce1eb] bg-[#ffffff] focus:border-[#6c5ce7] focus:ring-2 focus:ring-[#6c5ce7]'
                        }`}
                    />
                  ))}
                </div>

                {validationError && (
                  <p
                    role="alert"
                    className="mt-2 text-xs font-medium text-[#d65b65]"
                  >
                    {validationError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-[#6e7787]">
                  Didn&apos;t receive the code?
                </span>
                {secondsLeft > 0 ? (
                  <span className="font-medium text-[#6c5ce7]">
                    Resend code in {formattedCountdown}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendCode}
                    disabled={loading || !hasEmail}
                    className="font-medium text-[#6c5ce7] hover:text-[#5b4bc9] hover:underline disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    Resend code
                  </button>
                )}
              </div>

              <Button
                type="submit"
                variant="purple"
                size="md"
                width="full"
                loading={loading}
              >
                Verify email
              </Button>
            </form>

            <p className="mt-6 text-center text-xs text-[#6c5ce7]">
              <button
                type="button"
                onClick={handleChangeEmail}
                className="hover:text-[#5b4bc9] hover:underline cursor-pointer"
              >
                Wrong email address? Change email
              </button>
            </p>

            <div className="mt-6 rounded-[8px] bg-[#f4f3ff] px-4 py-3 text-xs text-[#6e7787]">
              Your verification code expires in 5 minutes. Never share this
              code with anyone.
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
