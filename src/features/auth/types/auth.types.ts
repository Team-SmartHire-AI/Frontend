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

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  status: string;
}

export interface LoginResponseData {
  user: AuthUser;
  accessToken?: string;
}

export interface RegisterResponseData {
  user: AuthUser;
}

export interface VerifyOtpPayload {
  email: string;
  otp: string;
}

export interface VerifyOtpResponseData {
  user: AuthUser;
}

export interface ResendOtpPayload {
  email: string;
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
  user: AuthUser | null;
  pendingVerificationEmail: string | null;
  otpResentMessage: string | null;
  forgotPasswordMessage: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}
