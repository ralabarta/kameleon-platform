'use client';

/**
 * Permission Error Component
 *
 * Displays helpful, user-friendly messages when permission is denied.
 * Provides context and suggested actions.
 */

import React from 'react';
import { Lock, AlertCircle, Info, ArrowLeft, Mail } from 'lucide-react';

interface PermissionErrorProps {
  /** The permission that was denied */
  permission?: string;
  /** The action that was attempted */
  action?: string;
  /** The resource being accessed */
  resource?: string;
  /** Optional custom message */
  message?: string;
  /** Whether to show admin contact option */
  showContactAdmin?: boolean;
  /** Callback when user clicks "Go Back" */
  onGoBack?: () => void;
}

/**
 * Human-readable permission descriptions
 */
const PERMISSION_DESCRIPTIONS: Record<string, string> = {
  'platform.user.invite': 'invite new users to the organization',
  'platform.user.manage': 'manage user accounts and roles',
  'platform.role.manage': 'create and edit roles',
  'platform.role.assign': 'assign roles to users',
  'platform.module.manage': 'enable or disable modules',
  'platform.audit.view': 'view the audit log',
  'platform.tenant.settings': 'modify organization settings',
  'projects.project.create': 'create new projects',
  'projects.project.view': 'view projects',
  'projects.project.manage': 'manage project settings',
  'projects.ticket.create': 'create tickets',
  'projects.ticket.manage': 'manage tickets',
};

/**
 * Get human-readable description for a permission
 */
function getPermissionDescription(permission: string): string {
  return PERMISSION_DESCRIPTIONS[permission] || permission.replace(/\./g, ' ');
}

/**
 * Main Permission Error component
 */
export function PermissionError({
  permission,
  action,
  resource,
  message,
  showContactAdmin = true,
  onGoBack,
}: PermissionErrorProps) {
  const actionText = action || (permission && getPermissionDescription(permission)) || 'perform this action';
  const resourceText = resource ? ` on ${resource}` : '';

  return (
    <div className="flex flex-col items-center justify-center py-12 px-4">
      <div className="bg-red-50 dark:bg-red-950/20 rounded-full p-4 mb-6">
        <Lock className="h-12 w-12 text-red-500" />
      </div>

      <h2 className="text-2xl font-bold mb-2">Access Denied</h2>

      <p className="text-muted-foreground text-center max-w-md mb-6">
        {message || (
          <>
            You don't have permission to <strong>{actionText}</strong>
            {resourceText}.
          </>
        )}
      </p>

      {/* Helpful information box */}
      <div className="bg-muted/50 rounded-lg p-4 max-w-md w-full mb-6">
        <div className="flex items-start gap-3">
          <Info className="h-5 w-5 text-blue-500 mt-0.5 flex-shrink-0" />
          <div className="text-sm">
            <p className="font-medium mb-1">Why am I seeing this?</p>
            <p className="text-muted-foreground">
              Your current role doesn't include the required permission for this action.
              Permissions are managed by your organization's administrators.
            </p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-3 justify-center">
        {onGoBack && (
          <button
            onClick={onGoBack}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
          >
            <ArrowLeft className="h-4 w-4" />
            Go Back
          </button>
        )}

        {showContactAdmin && (
          <button
            onClick={() => {
              window.location.href = 'mailto:admin@example.com?subject=Permission%20Request';
            }}
            className="flex items-center gap-2 px-4 py-2 border rounded-md hover:bg-accent"
          >
            <Mail className="h-4 w-4" />
            Contact Administrator
          </button>
        )}
      </div>

      {/* Technical details (for developers) */}
      {permission && process.env.NODE_ENV === 'development' && (
        <details className="mt-6 text-xs text-muted-foreground">
          <summary className="cursor-pointer">Technical Details</summary>
          <pre className="mt-2 p-2 bg-muted rounded">
            Permission: {permission}
          </pre>
        </details>
      )}
    </div>
  );
}

/**
 * Inline permission warning for disabled buttons/elements
 */
export function PermissionTooltip({
  permission,
  children,
}: {
  permission: string;
  children: React.ReactNode;
}) {
  const [showTooltip, setShowTooltip] = React.useState(false);
  const description = getPermissionDescription(permission);

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <div className="opacity-50 cursor-not-allowed">{children}</div>

      {showTooltip && (
        <div className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 p-3 bg-popover border rounded-lg shadow-lg text-sm">
          <div className="flex items-start gap-2 mb-2">
            <Lock className="h-4 w-4 text-yellow-500 mt-0.5 flex-shrink-0" />
            <p className="font-medium">Permission Required</p>
          </div>
          <p className="text-muted-foreground text-xs">
            You need permission to <strong>{description}</strong> to use this feature.
          </p>
          <div className="w-3 h-3 bg-popover border-b border-r absolute -bottom-1.5 left-1/2 -translate-x-1/2 rotate-45" />
        </div>
      )}
    </div>
  );
}

/**
 * Alert banner for permission warnings
 */
export function PermissionAlert({
  message,
  permission,
}: {
  message?: string;
  permission?: string;
}) {
  const description = permission ? getPermissionDescription(permission) : '';

  return (
    <div className="flex items-start gap-3 p-4 bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
      <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
      <div>
        <p className="font-medium text-yellow-800 dark:text-yellow-200">
          Limited Access
        </p>
        <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
          {message || (
            <>
              You don't have permission to {description || 'perform some actions'}.
              Contact your administrator if you need access.
            </>
          )}
        </p>
      </div>
    </div>
  );
}

export default PermissionError;
