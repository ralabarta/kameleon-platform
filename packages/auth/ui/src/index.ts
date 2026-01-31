/**
 * @org/auth-ui
 *
 * React UI components for authentication.
 *
 * @example
 * ```tsx
 * import { LoginForm, RegisterForm, UserMenu } from '@org/auth-ui';
 * import { es, en } from '@org/auth-ui';
 *
 * function LoginPage() {
 *   return (
 *     <LoginForm
 *       onSuccess={() => navigate('/dashboard')}
 *       translations={es}
 *     />
 *   );
 * }
 * ```
 */

// Components
export {
  LoginForm,
  RegisterForm,
  ForgotPasswordForm,
  ProfileForm,
  UserMenu,
} from './components';

export type {
  LoginFormProps,
  RegisterFormProps,
  ForgotPasswordFormProps,
  ProfileFormProps,
  UserMenuProps,
} from './components';

// i18n
export { es } from './i18n/es';
export { en } from './i18n/en';
export type { AuthTranslations } from './i18n/es';
