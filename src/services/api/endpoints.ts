export const API_ENDPOINTS = {
    ADMIN: {
        LOGIN: '/admin/login',
        ME: '/admin/me',
    },
    AUTH: {
        LOGIN: '/auth/login',
        REGISTER: '/auth/register',
        RECRUITER_REGISTER: '/auth/recruiter-register',
        VERIFY_OTP: '/auth/verify-otp',
        RESEND_OTP: '/auth/resend-otp',
        REFRESH: '/auth/refresh',
        LOGOUT: '/auth/logout',
        GOOGLE: '/auth/google',
        GITHUB: '/auth/github',
    },
} as const;
