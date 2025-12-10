/**
 * @org/auth-ui - ProfileForm Component
 *
 * User profile editing form with validation.
 */

import React, { useState, useEffect } from 'react';
import { useUser } from '@org/auth-client';
import type { UpdateProfileDto } from '@org/auth-types';
import type { AuthTranslations } from '../i18n';
import { es } from '../i18n';

export interface ProfileFormProps {
  /** Callback when profile update succeeds */
  onSuccess?: () => void;
  /** Custom translations */
  translations?: AuthTranslations;
  /** Custom CSS class */
  className?: string;
  /** Show all optional fields */
  showExtendedFields?: boolean;
}

/**
 * Profile form component
 *
 * Allows users to update their profile information including:
 * - Personal info (firstName, lastName, displayName)
 * - Contact info (phone, mobile)
 * - Professional info (title, jobTitle, department)
 * - Preferences (timezone, language)
 *
 * @example
 * ```tsx
 * <ProfileForm
 *   onSuccess={() => showNotification('Profile updated!')}
 *   showExtendedFields={true}
 * />
 * ```
 */
export function ProfileForm({
  onSuccess,
  translations = es,
  className = '',
  showExtendedFields = true,
}: ProfileFormProps) {
  const { user, updateProfile, isLoading } = useUser();
  const t = translations;

  const [formData, setFormData] = useState<UpdateProfileDto>({
    firstName: '',
    lastName: '',
    displayName: '',
    phone: '',
    mobile: '',
    title: '',
    jobTitle: '',
    department: '',
    timezone: '',
    language: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof UpdateProfileDto, string>>>({});
  const [serverError, setServerError] = useState<string>('');
  const [isFormDirty, setIsFormDirty] = useState(false);

  // Initialize form with user data
  useEffect(() => {
    if (user?.profile) {
      setFormData({
        firstName: user.profile.firstName || '',
        lastName: user.profile.lastName || '',
        displayName: user.profile.displayName || '',
        phone: user.profile.phone || '',
        mobile: user.profile.mobile || '',
        title: user.profile.title || '',
        jobTitle: user.profile.jobTitle || '',
        department: user.profile.department || '',
        timezone: user.profile.timezone || '',
        language: user.profile.language || '',
      });
    }
  }, [user]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setIsFormDirty(true);

    // Clear field error on change
    if (errors[name as keyof UpdateProfileDto]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    setServerError('');
  };

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof UpdateProfileDto, string>> = {};

    // Phone validation (E.164 format if provided)
    if (formData.phone && !/^\+?[1-9]\d{1,14}$/.test(formData.phone)) {
      newErrors.phone = t.validation.phoneInvalid;
    }

    if (formData.mobile && !/^\+?[1-9]\d{1,14}$/.test(formData.mobile)) {
      newErrors.mobile = t.validation.phoneInvalid;
    }

    // Display name validation (if provided, must be valid)
    if (formData.displayName) {
      if (formData.displayName.length > 200) {
        newErrors.displayName = 'Display name is too long';
      }
      if (!/^[a-zA-Z0-9\s\-_.áéíóúÁÉÍÓÚñÑ]+$/.test(formData.displayName)) {
        newErrors.displayName = 'Display name contains invalid characters';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');

    if (!validate()) return;

    // Only send changed fields (remove empty strings)
    const dataToSend: UpdateProfileDto = {};
    (Object.keys(formData) as Array<keyof UpdateProfileDto>).forEach((key) => {
      const value = formData[key];
      if (value && value.trim() !== '') {
        dataToSend[key] = value;
      }
    });

    try {
      await updateProfile.mutateAsync(dataToSend);
      setIsFormDirty(false);
      onSuccess?.();
    } catch (error: any) {
      const errorCode = error?.response?.data?.error?.code || 'UNKNOWN_ERROR';
      setServerError(t.errors[errorCode as keyof typeof t.errors] || t.errors.UNKNOWN_ERROR);
    }
  };

  if (!user) {
    return (
      <div className={`auth-profile-form ${className}`}>
        <div className="auth-form-error" role="alert">
          {t.errors.USER_NOT_FOUND}
        </div>
      </div>
    );
  }

  return (
    <div className={`auth-profile-form ${className}`}>
      <div className="auth-form-header">
        <h1 className="auth-form-title">{t.profile.title}</h1>
        <p className="auth-form-subtitle">{t.profile.subtitle}</p>
      </div>

      <form onSubmit={handleSubmit} className="auth-form" noValidate>
        {serverError && (
          <div className="auth-form-error" role="alert">
            {serverError}
          </div>
        )}

        {/* Personal Information */}
        <div className="auth-form-section">
          <h2 className="auth-form-section-title">{t.profile.personalInfo}</h2>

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

          <div className="auth-form-field">
            <label htmlFor="displayName" className="auth-form-label">
              {t.profile.displayName}
            </label>
            <input
              id="displayName"
              name="displayName"
              type="text"
              value={formData.displayName || ''}
              onChange={handleChange}
              className={`auth-form-input ${errors.displayName ? 'auth-form-input-error' : ''}`}
              disabled={isLoading}
            />
            {errors.displayName && (
              <p className="auth-form-field-error" role="alert">
                {errors.displayName}
              </p>
            )}
          </div>
        </div>

        {/* Contact Information */}
        <div className="auth-form-section">
          <h2 className="auth-form-section-title">{t.profile.contactInfo}</h2>

          <div className="auth-form-field">
            <label htmlFor="email" className="auth-form-label">
              {t.common.email}
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={user.email}
              className="auth-form-input"
              disabled
              title="Email cannot be changed"
            />
            <p className="auth-form-field-hint">Email cannot be changed</p>
          </div>

          <div className="auth-form-row">
            <div className="auth-form-field">
              <label htmlFor="phone" className="auth-form-label">
                {t.common.phone}
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                value={formData.phone || ''}
                onChange={handleChange}
                className={`auth-form-input ${errors.phone ? 'auth-form-input-error' : ''}`}
                disabled={isLoading}
                placeholder="+34123456789"
              />
              {errors.phone && (
                <p className="auth-form-field-error" role="alert">
                  {errors.phone}
                </p>
              )}
            </div>

            <div className="auth-form-field">
              <label htmlFor="mobile" className="auth-form-label">
                {t.common.mobile}
              </label>
              <input
                id="mobile"
                name="mobile"
                type="tel"
                autoComplete="tel"
                value={formData.mobile || ''}
                onChange={handleChange}
                className={`auth-form-input ${errors.mobile ? 'auth-form-input-error' : ''}`}
                disabled={isLoading}
                placeholder="+34987654321"
              />
              {errors.mobile && (
                <p className="auth-form-field-error" role="alert">
                  {errors.mobile}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Professional Information */}
        {showExtendedFields && (
          <div className="auth-form-section">
            <h2 className="auth-form-section-title">{t.profile.professionalInfo}</h2>

            <div className="auth-form-field">
              <label htmlFor="title" className="auth-form-label">
                {t.profile.userTitle}
              </label>
              <select
                id="title"
                name="title"
                value={formData.title || ''}
                onChange={handleChange}
                className="auth-form-input"
                disabled={isLoading}
              >
                <option value="">Select title</option>
                <option value="mr">Mr.</option>
                <option value="mrs">Mrs.</option>
                <option value="ms">Ms.</option>
                <option value="dr">Dr.</option>
                <option value="prof">Prof.</option>
              </select>
            </div>

            <div className="auth-form-field">
              <label htmlFor="jobTitle" className="auth-form-label">
                {t.profile.jobTitle}
              </label>
              <input
                id="jobTitle"
                name="jobTitle"
                type="text"
                value={formData.jobTitle || ''}
                onChange={handleChange}
                className="auth-form-input"
                disabled={isLoading}
              />
            </div>

            <div className="auth-form-field">
              <label htmlFor="department" className="auth-form-label">
                {t.profile.department}
              </label>
              <input
                id="department"
                name="department"
                type="text"
                value={formData.department || ''}
                onChange={handleChange}
                className="auth-form-input"
                disabled={isLoading}
              />
            </div>
          </div>
        )}

        {/* Preferences */}
        {showExtendedFields && (
          <div className="auth-form-section">
            <h2 className="auth-form-section-title">{t.profile.preferences}</h2>

            <div className="auth-form-field">
              <label htmlFor="language" className="auth-form-label">
                {t.profile.language}
              </label>
              <select
                id="language"
                name="language"
                value={formData.language || ''}
                onChange={handleChange}
                className="auth-form-input"
                disabled={isLoading}
              >
                <option value="">Select language</option>
                <option value="es">Español</option>
                <option value="en">English</option>
              </select>
            </div>

            <div className="auth-form-field">
              <label htmlFor="timezone" className="auth-form-label">
                {t.profile.timezone}
              </label>
              <select
                id="timezone"
                name="timezone"
                value={formData.timezone || ''}
                onChange={handleChange}
                className="auth-form-input"
                disabled={isLoading}
              >
                <option value="">Select timezone</option>
                <option value="Europe/Madrid">Europe/Madrid (UTC+1)</option>
                <option value="Europe/London">Europe/London (UTC+0)</option>
                <option value="America/New_York">America/New_York (UTC-5)</option>
                <option value="America/Los_Angeles">America/Los_Angeles (UTC-8)</option>
                <option value="Asia/Tokyo">Asia/Tokyo (UTC+9)</option>
              </select>
            </div>
          </div>
        )}

        <div className="auth-form-actions">
          <button
            type="submit"
            disabled={isLoading || !isFormDirty}
            className="auth-form-submit"
          >
            {isLoading ? t.common.loading : t.profile.submit}
          </button>
          {isFormDirty && (
            <p className="auth-form-hint">You have unsaved changes</p>
          )}
        </div>
      </form>
    </div>
  );
}
