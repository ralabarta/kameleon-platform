/**
 * @org/auth-ui - ForgotPasswordForm Component
 */

import React, { useState } from 'react';
import { useAuth } from '@org/auth-client';
import type { ForgotPasswordDto } from '@org/auth-types';
import type { AuthTranslations } from '../i18n';
import { es } from '../i18n';

export interface ForgotPasswordFormProps {
  onSuccess?: () => void;
  onBackToLogin?: () => void;
  translations?: AuthTranslations;
  className?: string;
}

export function ForgotPasswordForm({
  onSuccess,
  onBackToLogin,
  translations = es,
  className = '',
}: ForgotPasswordFormProps) {
  const { forgotPassword, isLoading } = useAuth();
  const t = translations;

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email) {
      setError(t.validation.required);
      return;
    }

    if (!/\S+@\S+\.\S+/.test(email)) {
      setError(t.validation.emailInvalid);
      return;
    }

    try {
      await forgotPassword.mutateAsync({ email });
      setSuccess(true);
      onSuccess?.();
    } catch (err: any) {
      const errorCode = err?.response?.data?.error?.code || 'UNKNOWN_ERROR';
      setError(t.errors[errorCode as keyof typeof t.errors] || t.errors.UNKNOWN_ERROR);
    }
  };

  if (success) {
    return (
      <div className={`auth-forgot-password-form ${className}`}>
        <div className="auth-form-success">
          <h2>{t.common.success}</h2>
          <p>{t.forgotPassword.success}</p>
          <button onClick={onBackToLogin} className="auth-form-submit">
            {t.forgotPassword.backToLogin}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`auth-forgot-password-form ${className}`}>
      <div className="auth-form-header">
        <h1 className="auth-form-title">{t.forgotPassword.title}</h1>
        <p className="auth-form-subtitle">{t.forgotPassword.subtitle}</p>
      </div>

      <form onSubmit={handleSubmit} className="auth-form" noValidate>
        {error && (
          <div className="auth-form-error" role="alert">
            {error}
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
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="auth-form-input"
            disabled={isLoading}
          />
        </div>

        <button type="submit" disabled={isLoading} className="auth-form-submit">
          {isLoading ? t.common.loading : t.forgotPassword.submit}
        </button>

        <div className="auth-form-link-container">
          <button
            type="button"
            onClick={onBackToLogin}
            className="auth-form-link"
            disabled={isLoading}
          >
            {t.forgotPassword.backToLogin}
          </button>
        </div>
      </form>
    </div>
  );
}
