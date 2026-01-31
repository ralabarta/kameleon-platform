/**
 * Spanish translations for auth UI
 */
export const es = {
  // Common
  common: {
    email: 'Correo electrónico',
    password: 'Contraseña',
    confirmPassword: 'Confirmar contraseña',
    currentPassword: 'Contraseña actual',
    newPassword: 'Nueva contraseña',
    firstName: 'Nombre',
    lastName: 'Apellidos',
    phone: 'Teléfono',
    mobile: 'Móvil',
    submit: 'Enviar',
    cancel: 'Cancelar',
    save: 'Guardar',
    loading: 'Cargando...',
    error: 'Error',
    success: 'Éxito',
  },

  // Login Form
  login: {
    title: 'Iniciar sesión',
    subtitle: 'Accede a tu cuenta',
    rememberMe: 'Recordarme',
    forgotPassword: '¿Olvidaste tu contraseña?',
    submit: 'Iniciar sesión',
    noAccount: '¿No tienes cuenta?',
    signUp: 'Regístrate',
    error: 'Email o contraseña incorrectos',
    success: 'Sesión iniciada correctamente',
  },

  // Register Form
  register: {
    title: 'Crear cuenta',
    subtitle: 'Regístrate para comenzar',
    submit: 'Crear cuenta',
    hasAccount: '¿Ya tienes cuenta?',
    signIn: 'Inicia sesión',
    termsAccept: 'Acepto los',
    terms: 'términos y condiciones',
    privacy: 'política de privacidad',
    error: 'Error al crear la cuenta',
    success: 'Cuenta creada correctamente',
    emailExists: 'Este email ya está registrado',
  },

  // Forgot Password Form
  forgotPassword: {
    title: 'Recuperar contraseña',
    subtitle: 'Te enviaremos un enlace para resetear tu contraseña',
    submit: 'Enviar enlace',
    backToLogin: 'Volver al inicio de sesión',
    error: 'Error al enviar el enlace',
    success: 'Enlace enviado. Revisa tu correo electrónico',
    emailNotFound: 'No encontramos una cuenta con este email',
  },

  // Reset Password Form
  resetPassword: {
    title: 'Resetear contraseña',
    subtitle: 'Introduce tu nueva contraseña',
    submit: 'Cambiar contraseña',
    error: 'Error al cambiar la contraseña',
    success: 'Contraseña cambiada correctamente',
    tokenExpired: 'El enlace ha expirado',
    passwordsDontMatch: 'Las contraseñas no coinciden',
  },

  // Change Password Form
  changePassword: {
    title: 'Cambiar contraseña',
    subtitle: 'Actualiza tu contraseña',
    submit: 'Cambiar contraseña',
    error: 'Error al cambiar la contraseña',
    success: 'Contraseña cambiada correctamente',
    incorrectPassword: 'La contraseña actual es incorrecta',
    passwordsDontMatch: 'Las contraseñas no coinciden',
  },

  // Profile Form
  profile: {
    title: 'Mi perfil',
    subtitle: 'Gestiona tu información personal',
    personalInfo: 'Información personal',
    contactInfo: 'Información de contacto',
    professionalInfo: 'Información profesional',
    preferences: 'Preferencias',
    displayName: 'Nombre para mostrar',
    userTitle: 'Título',
    jobTitle: 'Cargo',
    department: 'Departamento',
    company: 'Empresa',
    timezone: 'Zona horaria',
    language: 'Idioma',
    avatarUrl: 'URL del avatar',
    submit: 'Guardar cambios',
    error: 'Error al actualizar el perfil',
    success: 'Perfil actualizado correctamente',
  },

  // User Menu
  userMenu: {
    profile: 'Mi perfil',
    settings: 'Configuración',
    logout: 'Cerrar sesión',
    logoutConfirm: '¿Estás seguro de que quieres cerrar sesión?',
  },

  // Validation
  validation: {
    required: 'Este campo es obligatorio',
    emailInvalid: 'Email inválido',
    passwordTooShort: 'La contraseña debe tener al menos 8 caracteres',
    passwordTooWeak: 'La contraseña debe contener mayúsculas, minúsculas y números',
    passwordsDontMatch: 'Las contraseñas no coinciden',
    phoneInvalid: 'Formato de teléfono inválido (usa formato internacional)',
  },

  // Error messages
  errors: {
    INVALID_CREDENTIALS: 'Email o contraseña incorrectos',
    EMAIL_NOT_VERIFIED: 'Debes verificar tu email antes de continuar',
    USER_NOT_FOUND: 'Usuario no encontrado',
    EMAIL_ALREADY_EXISTS: 'Este email ya está registrado',
    TOKEN_EXPIRED: 'La sesión ha expirado',
    INVALID_TOKEN: 'Token inválido o expirado',
    PASSWORD_TOO_WEAK: 'La contraseña no cumple los requisitos de seguridad',
    PASSWORDS_DONT_MATCH: 'Las contraseñas no coinciden',
    INCORRECT_PASSWORD: 'La contraseña actual es incorrecta',
    SESSION_EXPIRED: 'Tu sesión ha expirado',
    USER_SUSPENDED: 'Tu cuenta ha sido suspendida',
    NETWORK_ERROR: 'Error de conexión. Por favor, intenta de nuevo',
    UNKNOWN_ERROR: 'Ha ocurrido un error inesperado',
  },
};

// Type definition (without 'as const' to allow flexibility for other languages)
export type AuthTranslations = typeof es;
