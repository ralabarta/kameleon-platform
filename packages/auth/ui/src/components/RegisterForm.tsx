/**
 * @org/auth-ui - RegisterForm Component
 *
 * Registration form for new user signup.
 */

import React, { useState } from 'react';
import { useAuth } from '@org/auth-client';
import type { SignUpDto } from '@org/auth-types';
import type { AuthTranslations } from '../i18n';
import { es } from '../i18n';

export interface RegisterFormProps {
  /** Callback when registration succeeds */
  onSuccess?: () => void;
  /** Callback when navigating to login */
  onSignInClick?: () => void;
  /** Custom translations */
  translations?: AuthTranslations;
  /** Custom CSS class */
  className?: string;
  /** Show sign in link */
  showSignInLink?: boolean;
  /** Require name fields */
  requireNames?: boolean;
}

/**
 * Register form component
 *
 * @example
 * ```tsx
 * <RegisterForm
 *   onSuccess={() => navigate('/dashboard')}
 *   onSignInClick={() => navigate('/login')}
 * />
 * ```
 */
export function RegisterForm({
  onSuccess,
  onSignInClick,
  translations = es,
  className = '',
  showSignInLink = true,
  requireNames = false,
}: RegisterFormProps) {
  const { signUp, isLoading } = useAuth();
  const t = translations;

  const [formData, setFormData] = useState<SignUpDto>({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
  });
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Partial<Record<keyof SignUpDto | 'confirmPassword', string>>>({});
  const [serverError, setServerError] = useState<string>('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    if (name === 'confirmPassword') {
      setConfirmPassword(value);
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }

    // Clear field error on change
    if (errors[name as keyof typeof errors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    setServerError('');
  };

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof SignUpDto | 'confirmPassword', string>> = {};

    // Email validation
    if (!formData.email) {
      newErrors.email = t.validation.required;
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = t.validation.emailInvalid;
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = t.validation.required;
    } else if (formData.password.length < 8) {
      newErrors.password = t.validation.passwordTooShort;
    } else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/.test(formData.password)) {
      newErrors.password = t.validation.passwordTooWeak;
    }

    // Confirm password validation
    if (!confirmPassword) {
      newErrors.confirmPassword = t.validation.required;
    } else if (formData.password !== confirmPassword) {
      newErrors.confirmPassword = t.validation.passwordsDontMatch;
    }

    // Name validation (if required)
    if (requireNames) {
      if (!formData.firstName) {
        newErrors.firstName = t.validation.required;
      }
      if (!formData.lastName) {
        newErrors.lastName = t.validation.required;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');

    if (!validate()) return;

    try {
      await signUp.mutateAsync(formData);
      onSuccess?.();
    } catch (error: any) {
      const errorCode = error?.response?.data?.error?.code || 'UNKNOWN_ERROR';
      setServerError(t.errors[errorCode as keyof typeof t.errors] || t.errors.UNKNOWN_ERROR);
    }
  };

  return (
    <div className={`auth-register-form ${className}`}>
      <div className="auth-form-header">
        <h1 className="auth-form-title">{t.register.title}</h1>
        <p className="auth-form-subtitle">{t.register.subtitle}</p>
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
            autoComplete="new-password"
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

        <div className="auth-form-field">
          <label htmlFor="confirmPassword" className="auth-form-label">
            {t.common.confirmPassword}
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={handleChange}
            className={`auth-form-input ${errors.confirmPassword ? 'auth-form-input-error' : ''}`}
            disabled={isLoading}
          />
          {errors.confirmPassword && (
            <p className="auth-form-field-error" role="alert">
              {errors.confirmPassword}
            </p>
          )}
        </div>

        <div className="auth-form-row">
          <div className="auth-form-field">
            <label htmlFor="firstName" className="auth-form-label">
              {t.common.firstName}
            </label>
            <input
              id="firstName"
              name="firstName"
              type="text"
              autoComplete="given-name"
              required={requireNames}
              value={formData.firstName || ''}
              onChange={handleChange}
              className={`auth-form-input ${errors.firstName ? 'auth-form-input-error' : ''}`}
              disabled={isLoading}
            />
            {errors.firstName && (
              <p className="auth-form-field-error" role="alert">
                {errors.firstName}
              </p>
            )}
          </div>

          <div className="auth-form-field">
            <label htmlFor="lastName" className="auth-form-label">
              {t.common.lastName}
            </label>
            <input
              id="lastName"
              name="lastName"
              type="text"
              autoComplete="family-name"
              required={requireNames}
              value={formData.lastName || ''}
              onChange={handleChange}
              className={`auth-form-input ${errors.lastName ? 'auth-form-input-error' : ''}`}
              disabled={isLoading}
            />
            {errors.lastName && (
              <p className="auth-form-field-error" role="alert">
                {errors.lastName}
              </p>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="auth-form-submit"
        >
          {isLoading ? t.common.loading : t.register.submit}
        </button>

        {showSignInLink && (
          <div className="auth-form-footer">
            <p className="auth-form-footer-text">
              {t.register.hasAccount}{' '}
              <button
                type="button"
                onClick={onSignInClick}
                className="auth-form-link"
                disabled={isLoading}
              >
                {t.register.signIn}
              </button>
            </p>
          </div>
        )}
      </form>
    </div>
  );
}
