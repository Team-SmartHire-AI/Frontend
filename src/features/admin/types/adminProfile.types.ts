export interface AdminProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateAdminProfilePayload {
  name: string;
}

export interface AdminProfileFormValues {
  name: string;
}

export interface AdminProfileState {
  profile: AdminProfile | null;
  verified: boolean;
  unavailable: boolean;
  loading: boolean;
  updating: boolean;
  error: string | null;
  successMessage: string | null;
}
