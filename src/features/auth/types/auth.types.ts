export type OtpPurpose = 'EMAIL_VERIFICATION' | 'PASSWORD_RESET';

export interface LoginFormValues {
  email: string;
  password: string;
}

export type RegisterRole = 'candidate';

export interface RegisterFormValues {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  role: RegisterRole;
}

export interface RecruiterRegisterFormValues {
  companyName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface RecruiterRegisterPayload {
  companyName: string;
  email: string;
  password: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role?: string;
  status: string;
}

export interface LoginResponseData {
  user: AuthUser;
  accessToken: string;
}

export interface RecruiterRegisterResponseData {
  user: AuthUser;
}

export interface RegisterResponseData {
  user: AuthUser;
}

export interface VerifyOtpPayload {
  email: string;
  otp: string;
  purpose?: OtpPurpose;
}

export interface VerifyOtpResponseData {
  user: AuthUser;
  accessToken?: string;
  resetToken?: string;
}

export interface ResendOtpPayload {
  email: string;
  purpose?: OtpPurpose;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
}

export interface IdentityHealthData {
  service: string;
  status: string;
  timestamp: string;
  uptime: number;
}

export interface AuthThunkError {
  message: string;
  fieldErrors?: Record<string, string>;
}

export interface AuthState {
  sessionGeneration: number;
  user: AuthUser | null;
  accessToken: string | null;
  pendingVerificationEmail: string | null;
  otpResentMessage: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}

export interface PasswordRecoveryState {
  email: string | null;
  resetToken: string | null;
  forgotPasswordMessage: string | null;
  otpResentMessage: string | null;
  loading: boolean;
  error: string | null;
}
