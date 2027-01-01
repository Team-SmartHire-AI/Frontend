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
  JOBS: {
    BASE: '/jobs',
    BY_ID: (jobId: string) => `/jobs/${jobId}`,
    PUBLISH: (jobId: string) => `/jobs/${jobId}/publish`,
    UNPUBLISH: (jobId: string) => `/jobs/${jobId}/unpublish`,
    CLOSE: (jobId: string) => `/jobs/${jobId}/close`,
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
  HEALTH: {
    IDENTITY: '/identity/health',
  },
} as const;
