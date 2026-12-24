import { useForgotPassword } from '../hooks/useForgotPassword';
import { ForgotPasswordPage } from './ForgotPasswordPage';

export const ForgotPasswordRoutePage = () => {
  const {
    loading,
    error,
    successMessage,
    handleForgotPassword,
    clearError,
    clearSuccess,
  } = useForgotPassword();

  return (
    <ForgotPasswordPage
      loading={loading}
      error={error}
      successMessage={successMessage}
      onSubmit={handleForgotPassword}
      onClearError={clearError}
      onClearSuccess={clearSuccess}
    />
  );
};
