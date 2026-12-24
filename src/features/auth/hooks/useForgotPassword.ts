import { useCallback, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import {
  clearAuthError,
  clearForgotPasswordMessage,
} from '../store/authSlice';
import { forgotPasswordThunk } from '../store/authThunk';

export const useForgotPassword = () => {
  const dispatch = useAppDispatch();
  const { loading, error, forgotPasswordMessage } = useAppSelector(
    (state) => state.auth,
  );

  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
      dispatch(clearForgotPasswordMessage());
    };
  }, [dispatch]);

  const handleForgotPassword = useCallback(
    (email: string) => {
      void dispatch(
        forgotPasswordThunk({
          email: email.trim().toLowerCase(),
        }),
      );
    },
    [dispatch],
  );

  const clearError = useCallback(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  const clearSuccess = useCallback(() => {
    dispatch(clearForgotPasswordMessage());
  }, [dispatch]);

  return {
    loading,
    error,
    successMessage: forgotPasswordMessage,
    handleForgotPassword,
    clearError,
    clearSuccess,
  };
};
