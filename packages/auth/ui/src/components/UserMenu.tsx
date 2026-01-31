/**
 * @org/auth-ui - UserMenu Component
 *
 * User dropdown menu with profile, settings, and logout options.
 */

import React, { useState, useRef, useEffect } from 'react';
import { useAuth, useUser } from '@org/auth-client';
import type { AuthTranslations } from '../i18n';
import { es } from '../i18n';

export interface UserMenuProps {
  /** Callback when profile option is clicked */
  onProfileClick?: () => void;
  /** Callback when settings option is clicked */
  onSettingsClick?: () => void;
  /** Callback after successful logout */
  onLogoutSuccess?: () => void;
  /** Custom translations */
  translations?: AuthTranslations;
  /** Custom CSS class */
  className?: string;
  /** Show avatar */
  showAvatar?: boolean;
  /** Show user name */
  showName?: boolean;
  /** Show settings option */
  showSettings?: boolean;
  /** Confirm before logout */
  confirmLogout?: boolean;
}

/**
 * User menu component
 *
 * Displays current user info and provides navigation to:
 * - User profile
 * - Settings
 * - Logout
 *
 * @example
 * ```tsx
 * <UserMenu
 *   onProfileClick={() => navigate('/profile')}
 *   onSettingsClick={() => navigate('/settings')}
 *   onLogoutSuccess={() => navigate('/login')}
 * />
 * ```
 */
export function UserMenu({
  onProfileClick,
  onSettingsClick,
  onLogoutSuccess,
  translations = es,
  className = '',
  showAvatar = true,
  showName = true,
  showSettings = true,
  confirmLogout = true,
}: UserMenuProps) {
  const { signOut, isLoading } = useAuth();
  const { user } = useUser();
  const t = translations;

  const [isOpen, setIsOpen] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setShowConfirm(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        setShowConfirm(false);
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen]);

  const handleToggle = () => {
    setIsOpen(!isOpen);
    setShowConfirm(false);
  };

  const handleProfileClick = () => {
    setIsOpen(false);
    onProfileClick?.();
  };

  const handleSettingsClick = () => {
    setIsOpen(false);
    onSettingsClick?.();
  };

  const handleLogoutClick = () => {
    if (confirmLogout && !showConfirm) {
      setShowConfirm(true);
    } else {
      performLogout();
    }
  };

  const performLogout = async () => {
    try {
      await signOut.mutateAsync();
      setIsOpen(false);
      setShowConfirm(false);
      onLogoutSuccess?.();
    } catch (error) {
      // Error is handled by the signOut mutation
      console.error('Logout error:', error);
    }
  };

  const handleCancelLogout = () => {
    setShowConfirm(false);
  };

  if (!user) {
    return null;
  }

  // Get user display name
  const displayName = user.profile?.displayName ||
    (user.profile?.firstName && user.profile?.lastName
      ? `${user.profile.firstName} ${user.profile.lastName}`
      : user.profile?.firstName || user.email);

  // Get initials for avatar fallback
  const initials = user.profile?.firstName && user.profile?.lastName
    ? `${user.profile.firstName[0]}${user.profile.lastName[0]}`.toUpperCase()
    : (user.email?.[0] || '?').toUpperCase();

  return (
    <div className={`auth-user-menu ${className}`} ref={menuRef}>
      {/* Menu Trigger */}
      <button
        type="button"
        onClick={handleToggle}
        className="auth-user-menu-trigger"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        {showAvatar && (
          <div className="auth-user-menu-avatar">
            {user.profile?.avatarUrl ? (
              <img
                src={user.profile.avatarUrl}
                alt={displayName}
                className="auth-user-menu-avatar-img"
              />
            ) : (
              <span className="auth-user-menu-avatar-initials">{initials}</span>
            )}
          </div>
        )}
        {showName && (
          <span className="auth-user-menu-name">{displayName}</span>
        )}
        <svg
          className={`auth-user-menu-icon ${isOpen ? 'auth-user-menu-icon-open' : ''}`}
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M4 6L8 10L12 6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="auth-user-menu-dropdown">
          {/* User Info Header */}
          <div className="auth-user-menu-header">
            <div className="auth-user-menu-header-name">{displayName}</div>
            <div className="auth-user-menu-header-email">{user.email}</div>
          </div>

          <div className="auth-user-menu-divider" />

          {/* Menu Options */}
          <div className="auth-user-menu-options">
            {/* Profile */}
            <button
              type="button"
              onClick={handleProfileClick}
              className="auth-user-menu-option"
              disabled={isLoading}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M8 8C9.65685 8 11 6.65685 11 5C11 3.34315 9.65685 2 8 2C6.34315 2 5 3.34315 5 5C5 6.65685 6.34315 8 8 8Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M14 14C14 11.7909 11.3137 10 8 10C4.68629 10 2 11.7909 2 14"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>{t.userMenu.profile}</span>
            </button>

            {/* Settings */}
            {showSettings && (
              <button
                type="button"
                onClick={handleSettingsClick}
                className="auth-user-menu-option"
                disabled={isLoading}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M8 10C9.10457 10 10 9.10457 10 8C10 6.89543 9.10457 6 8 6C6.89543 6 6 6.89543 6 8C6 9.10457 6.89543 10 8 10Z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M13 8C13 8.34 12.98 8.67 12.94 9L14.36 10.05C14.5 10.15 14.54 10.34 14.46 10.5L13.1 12.98C13.02 13.14 12.83 13.2 12.67 13.14L11 12.46C10.67 12.71 10.31 12.92 9.92 13.08L9.68 14.86C9.66 15.04 9.5 15.17 9.32 15.17H6.68C6.5 15.17 6.34 15.04 6.32 14.86L6.08 13.08C5.69 12.92 5.33 12.71 5 12.46L3.33 13.14C3.17 13.2 2.98 13.14 2.9 12.98L1.54 10.5C1.46 10.34 1.5 10.15 1.64 10.05L3.06 9C3.02 8.67 3 8.34 3 8C3 7.66 3.02 7.33 3.06 7L1.64 5.95C1.5 5.85 1.46 5.66 1.54 5.5L2.9 3.02C2.98 2.86 3.17 2.8 3.33 2.86L5 3.54C5.33 3.29 5.69 3.08 6.08 2.92L6.32 1.14C6.34 0.96 6.5 0.83 6.68 0.83H9.32C9.5 0.83 9.66 0.96 9.68 1.14L9.92 2.92C10.31 3.08 10.67 3.29 11 3.54L12.67 2.86C12.83 2.8 13.02 2.86 13.1 3.02L14.46 5.5C14.54 5.66 14.5 5.85 14.36 5.95L12.94 7C12.98 7.33 13 7.66 13 8Z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>{t.userMenu.settings}</span>
              </button>
            )}
          </div>

          <div className="auth-user-menu-divider" />

          {/* Logout */}
          {!showConfirm ? (
            <button
              type="button"
              onClick={handleLogoutClick}
              className="auth-user-menu-option auth-user-menu-option-danger"
              disabled={isLoading}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M6 14H3C2.73478 14 2.48043 13.8946 2.29289 13.7071C2.10536 13.5196 2 13.2652 2 13V3C2 2.73478 2.10536 2.48043 2.29289 2.29289C2.48043 2.10536 2.73478 2 3 2H6"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M11 11L14 8L11 5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M14 8H6"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>{t.userMenu.logout}</span>
            </button>
          ) : (
            <div className="auth-user-menu-confirm">
              <p className="auth-user-menu-confirm-text">{t.userMenu.logoutConfirm}</p>
              <div className="auth-user-menu-confirm-actions">
                <button
                  type="button"
                  onClick={performLogout}
                  className="auth-user-menu-confirm-button auth-user-menu-confirm-button-danger"
                  disabled={isLoading}
                >
                  {isLoading ? t.common.loading : t.userMenu.logout}
                </button>
                <button
                  type="button"
                  onClick={handleCancelLogout}
                  className="auth-user-menu-confirm-button"
                  disabled={isLoading}
                >
                  {t.common.cancel}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
