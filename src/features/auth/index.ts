export { useForgotPassword } from './hooks/useForgotPassword';
export { useLogin } from './hooks/useLogin';
export { useOtpVerification } from './hooks/useOtpVerification';
export { useRegister } from './hooks/useRegister';
export { useResetPassword } from './hooks/useResetPassword';
export {
  CandidateRegister,
  ForgotPasswordPage,
  ForgotPasswordRoutePage,
  LoginPage,
  ResetPasswordPage,
  ResetPasswordRoutePage,
  VerifyOtpPage,
  VerifyOtpRoutePage,
} from './pages';
export {
  clearAuthError,
  clearForgotPasswordMessage,
  clearOtpResentMessage,
  clearPendingVerificationEmail,
  default as authReducer,
  logout,
} from './store/authSlice';
export {
  forgotPasswordThunk,
  loginThunk,
  registerThunk,
  resendOtpThunk,
  resetPasswordThunk,
  verifyOtpThunk,
} from './store/authThunk';
export type {
  AuthState,
  AuthThunkError,
  AuthUser,
  ForgotPasswordPayload,
  IdentityHealthData,
  LoginFormValues,
  LoginResponseData,
  RegisterFormValues,
  RegisterPayload,
  RegisterResponseData,
  RegisterRole,
  ResendOtpPayload,
  ResetPasswordPayload,
  VerifyOtpPayload,
  VerifyOtpResponseData,
} from './types/auth.types';
