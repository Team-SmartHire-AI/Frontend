import { Navigate } from 'react-router-dom';
import { ROUTES } from '../../../router/routes';
import { useOtpVerification } from '../hooks/useOtpVerification';
import { VerifyOtpPage } from './VerifyOtpPage';

export const VerifyOtpRoutePage = () => {
  const {
    email,
    loading,
    error,
    successMessage,
    handleVerify,
    handleResend,
    handleChangeEmail,
    clearError,
    clearSuccess,
  } = useOtpVerification();

  if (!email) {
    return <Navigate to={ROUTES.REGISTER} replace />;
  }

  return (
    <VerifyOtpPage
      email={email}
      loading={loading}
      error={error}
      successMessage={successMessage}
      onVerify={handleVerify}
      onResend={handleResend}
      onChangeEmail={handleChangeEmail}
      onClearError={clearError}
      onClearSuccess={clearSuccess}
    />
  );
};
