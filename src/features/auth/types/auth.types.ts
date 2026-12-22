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

export interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}
