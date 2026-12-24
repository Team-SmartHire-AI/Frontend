import { useResetPassword } from '../hooks/useResetPassword';
import { ResetPasswordPage } from './ResetPasswordPage';

export const ResetPasswordRoutePage = () => {
  const { loading, error, handleResetPassword, clearError } =
    useResetPassword();

  return (
    <ResetPasswordPage
      loading={loading}
      error={error}
      onSubmit={handleResetPassword}
      onClearError={clearError}
    />
  );
};
