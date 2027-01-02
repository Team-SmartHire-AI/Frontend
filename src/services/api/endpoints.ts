export const API_ENDPOINTS = {
  CANDIDATE_DASHBOARD: '/candidate/dashboard',
  ADMIN: {
    LOGIN: '/admin/login',
    ME: '/admin/me',
    PROFILE: '/admin/profile',
    COMPANIES: '/admin/companies',
  },
  ORGANIZATION: {
    PROFILE: '/organization/profile',
  },
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    RECRUITER_REGISTER: '/auth/recruiter-register',
    VERIFY_OTP: '/auth/verify-otp',
    RESEND_OTP: '/auth/resend-otp',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    GOOGLE: '/auth/google',
    GITHUB: '/auth/github',
  },
  RESUMES: {
    BASE: '/resumes',
    RULES: '/resumes/rules',
    BY_ID: (resumeId: string) => `/resumes/${resumeId}`,
    ACTIVATE: (resumeId: string) => `/resumes/${resumeId}/activate`,
    DOWNLOAD: (resumeId: string) => `/resumes/${resumeId}/download`,
  },
  HEALTH: {
    IDENTITY: '/identity/health',
  },
} as const;
