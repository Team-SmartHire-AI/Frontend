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
  role: string;
  status: string;
}

export interface LoginResponseData {
  user: AuthUser;
  accessToken: string;
}

export interface RecruiterRegisterResponseData {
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

export interface RegisterResponseData {
  user: AuthUser;
}

export interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}
