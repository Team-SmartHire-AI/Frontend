export interface LoginFormValues {
  email: string;
  password: string;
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
  status: string;
}

export interface LoginResponseData {
  user: AuthUser;
  accessToken?: string;
}

export interface RecruiterRegisterResponseData {
  user: AuthUser;
}

export interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}
