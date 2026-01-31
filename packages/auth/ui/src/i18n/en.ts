/**
 * English translations for auth UI
 */
export const en = {
  // Common
  common: {
    email: 'Email',
    password: 'Password',
    confirmPassword: 'Confirm password',
    currentPassword: 'Current password',
    newPassword: 'New password',
    firstName: 'First name',
    lastName: 'Last name',
    phone: 'Phone',
    mobile: 'Mobile',
    submit: 'Submit',
    cancel: 'Cancel',
    save: 'Save',
    loading: 'Loading...',
    error: 'Error',
    success: 'Success',
  },

  // Login Form
  login: {
    title: 'Sign in',
    subtitle: 'Access your account',
    rememberMe: 'Remember me',
    forgotPassword: 'Forgot your password?',
    submit: 'Sign in',
    noAccount: "Don't have an account?",
    signUp: 'Sign up',
    error: 'Invalid email or password',
    success: 'Signed in successfully',
  },

  // Register Form
  register: {
    title: 'Create account',
    subtitle: 'Sign up to get started',
    submit: 'Create account',
    hasAccount: 'Already have an account?',
    signIn: 'Sign in',
    termsAccept: 'I accept the',
    terms: 'terms and conditions',
    privacy: 'privacy policy',
    error: 'Error creating account',
    success: 'Account created successfully',
    emailExists: 'This email is already registered',
  },

  // Forgot Password Form
  forgotPassword: {
    title: 'Reset password',
    subtitle: "We'll send you a link to reset your password",
    submit: 'Send link',
    backToLogin: 'Back to sign in',
    error: 'Error sending link',
    success: 'Link sent. Check your email',
    emailNotFound: "We couldn't find an account with this email",
  },

  // Reset Password Form
  resetPassword: {
    title: 'Reset password',
    subtitle: 'Enter your new password',
    submit: 'Change password',
    error: 'Error changing password',
    success: 'Password changed successfully',
    tokenExpired: 'This link has expired',
    passwordsDontMatch: "Passwords don't match",
  },

  // Change Password Form
  changePassword: {
    title: 'Change password',
    subtitle: 'Update your password',
    submit: 'Change password',
    error: 'Error changing password',
    success: 'Password changed successfully',
    incorrectPassword: 'Current password is incorrect',
    passwordsDontMatch: "Passwords don't match",
  },

  // Profile Form
  profile: {
    title: 'My profile',
    subtitle: 'Manage your personal information',
    personalInfo: 'Personal information',
    contactInfo: 'Contact information',
    professionalInfo: 'Professional information',
    preferences: 'Preferences',
    displayName: 'Display name',
    userTitle: 'Title',
    jobTitle: 'Job title',
    department: 'Department',
    company: 'Company',
    timezone: 'Timezone',
    language: 'Language',
    avatarUrl: 'Avatar URL',
    submit: 'Save changes',
    error: 'Error updating profile',
    success: 'Profile updated successfully',
  },

  // User Menu
  userMenu: {
    profile: 'My profile',
    settings: 'Settings',
    logout: 'Sign out',
    logoutConfirm: 'Are you sure you want to sign out?',
  },

  // Validation
  validation: {
    required: 'This field is required',
    emailInvalid: 'Invalid email',
    passwordTooShort: 'Password must be at least 8 characters',
    passwordTooWeak: 'Password must contain uppercase, lowercase, and numbers',
    passwordsDontMatch: "Passwords don't match",
    phoneInvalid: 'Invalid phone format (use international format)',
  },

  // Error messages
  errors: {
    INVALID_CREDENTIALS: 'Invalid email or password',
    EMAIL_NOT_VERIFIED: 'You must verify your email before continuing',
    USER_NOT_FOUND: 'User not found',
    EMAIL_ALREADY_EXISTS: 'This email is already registered',
    TOKEN_EXPIRED: 'Session has expired',
    INVALID_TOKEN: 'Invalid or expired token',
    PASSWORD_TOO_WEAK: 'Password does not meet security requirements',
    PASSWORDS_DONT_MATCH: "Passwords don't match",
    INCORRECT_PASSWORD: 'Current password is incorrect',
    SESSION_EXPIRED: 'Your session has expired',
    USER_SUSPENDED: 'Your account has been suspended',
    NETWORK_ERROR: 'Connection error. Please try again',
    UNKNOWN_ERROR: 'An unexpected error occurred',
  },
} as const;
