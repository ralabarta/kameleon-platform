/**
 * @org/auth-ui - LoginForm Component
 *
 * Login form with email/password authentication.
 */

import React, { useState } from 'react';
import { useAuth } from '@org/auth-client';
import type { SignInDto } from '@org/auth-types';
import type { AuthTranslations } from '../i18n';
import { es } from '../i18n';

export interface LoginFormProps {
  /** Callback when login succeeds */
  onSuccess?: () => void;
  /** Callback when navigating to signup */
  onSignUpClick?: () => void;
  /** Callback when navigating to forgot password */
  onForgotPasswordClick?: () => void;
  /** Custom translations */
  translations?: AuthTranslations;
  /** Custom CSS class */
  className?: string;
  /** Show remember me checkbox */
  showRememberMe?: boolean;
  /** Show signup link */
  showSignUpLink?: boolean;
  /** Show forgot password link */
  showForgotPasswordLink?: boolean;
}

/**
 * Login form component
 *
 * @example
 * ```tsx
 * <LoginForm
 *   onSuccess={() => navigate('/dashboard')}
 *   onSignUpClick={() => navigate('/signup')}
 * />
 * ```
 */
export function LoginForm({
  onSuccess,
  onSignUpClick,
  onForgotPasswordClick,
  translations = es,
  className = '',
  showRememberMe = true,
  showSignUpLink = true,
  showForgotPasswordLink = true,
}: LoginFormProps) {
  const { signIn, isLoading } = useAuth();
  const t = translations;

  const [formData, setFormData] = useState<SignInDto>({
    email: '',
    password: '',
    rememberMe: false,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof SignInDto, string>>>({});
  const [serverError, setServerError] = useState<string>('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    // Clear field error on change
    if (errors[name as keyof SignInDto]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    setServerError('');
  };

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof SignInDto, string>> = {};

    if (!formData.email) {
      newErrors.email = t.validation.required;
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = t.validation.emailInvalid;
    }

    if (!formData.password) {
      newErrors.password = t.validation.required;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');

    if (!validate()) return;

    try {
      await signIn.mutateAsync(formData);
      onSuccess?.();
    } catch (error: any) {
      const errorCode = error?.response?.data?.error?.code || 'UNKNOWN_ERROR';
      setServerError(t.errors[errorCode as keyof typeof t.errors] || t.errors.UNKNOWN_ERROR);
    }
  };

  return (
    <div className={`auth-login-form ${className}`}>
      <div className="auth-form-header">
        <h1 className="auth-form-title">{t.login.title}</h1>
        <p className="auth-form-subtitle">{t.login.subtitle}</p>
      </div>

      <form onSubmit={handleSubmit} className="auth-form" noValidate>
        {serverError && (
          <div className="auth-form-error" role="alert">
            {serverError}
          </div>
        )}

        <div className="auth-form-field">
          <label htmlFor="email" className="auth-form-label">
            {t.common.email}
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={formData.email}
            onChange={handleChange}
            className={`auth-form-input ${errors.email ? 'auth-form-input-error' : ''}`}
            disabled={isLoading}
          />
          {errors.email && (
            <p className="auth-form-field-error" role="alert">
              {errors.email}
            </p>
          )}
        </div>

        <div className="auth-form-field">
          <label htmlFor="password" className="auth-form-label">
            {t.common.password}
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={formData.password}
            onChange={handleChange}
            className={`auth-form-input ${errors.password ? 'auth-form-input-error' : ''}`}
            disabled={isLoading}
          />
          {errors.password && (
            <p className="auth-form-field-error" role="alert">
              {errors.password}
            </p>
          )}
        </div>

        {showRememberMe && (
          <div className="auth-form-checkbox">
            <input
              id="rememberMe"
              name="rememberMe"
              type="checkbox"
              checked={formData.rememberMe}
              onChange={handleChange}
              className="auth-form-checkbox-input"
              disabled={isLoading}
            />
            <label htmlFor="rememberMe" className="auth-form-checkbox-label">
              {t.login.rememberMe}
            </label>
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="auth-form-submit"
        >
          {isLoading ? t.common.loading : t.login.submit}
        </button>

        {showForgotPasswordLink && (
          <div className="auth-form-link-container">
            <button
              type="button"
              onClick={onForgotPasswordClick}
              className="auth-form-link"
              disabled={isLoading}
            >
              {t.login.forgotPassword}
            </button>
          </div>
        )}

        {showSignUpLink && (
          <div className="auth-form-footer">
            <p className="auth-form-footer-text">
              {t.login.noAccount}{' '}
              <button
                type="button"
                onClick={onSignUpClick}
                className="auth-form-link"
                disabled={isLoading}
              >
                {t.login.signUp}
              </button>
            </p>
          </div>
        )}
      </form>
    </div>
  );
}
