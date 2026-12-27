export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PASSWORD_PATTERN = /^(?=.*\d)(?=.*[^A-Za-z0-9]).{8,20}$/;

export const PASSWORD_POLICY_MESSAGE =
  'Use 8 to 20 characters with at least 1 number and 1 special character';
const PERSONAL_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'ymail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'aol.com',
  'proton.me',
  'protonmail.com',
  'zoho.com',
  'mail.com',
  'gmx.com',
]);

export function isBusinessEmail(email: string): boolean {
  const domain = email.trim().toLowerCase().split('@')[1];
  if (!domain) {
    return false;
  }
  return !PERSONAL_EMAIL_DOMAINS.has(domain);
}

export const PASSWORD_VALIDATION_RULES = {
  required: 'Password is required',
  minLength: {
    value: 8,
    message: 'Password must be at least 8 characters',
  },
  maxLength: {
    value: 20,
    message: 'Password must not exceed 20 characters',
  },
  validate: {
    hasNumber: (value: string) =>
      /\d/.test(value) || 'Password must contain at least one number',
    hasSpecialChar: (value: string) =>
      /[^A-Za-z0-9]/.test(value) ||
      'Password must contain at least one special character',
  },
};

export const LOGIN_PASSWORD_VALIDATION_RULES = {
  required: 'Password is required',
  validate: {
    notOnlyWhitespace: (value: string) =>
      value.trim().length > 0 || 'Password is required',
  },
};
