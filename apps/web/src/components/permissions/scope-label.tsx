'use client';

/**
 * Permission Scope Label Component
 *
 * Shows visual distinction between "own" and "all" permission scopes.
 */

import React from 'react';
import { User, Users, Lock, Info } from 'lucide-react';

export type PermissionScope = 'own' | 'all' | 'none';

interface ScopeLabelProps {
  scope: PermissionScope;
  resource?: string;
  showDescription?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Scope descriptions
 */
const SCOPE_CONFIG = {
  own: {
    label: 'Own',
    description: 'Can only access resources you created',
    icon: User,
    color: 'text-blue-600 bg-blue-50 border-blue-200',
    darkColor: 'dark:text-blue-400 dark:bg-blue-950/30 dark:border-blue-800',
  },
  all: {
    label: 'All',
    description: 'Can access all resources in the organization',
    icon: Users,
    color: 'text-green-600 bg-green-50 border-green-200',
    darkColor: 'dark:text-green-400 dark:bg-green-950/30 dark:border-green-800',
  },
  none: {
    label: 'None',
    description: 'No access to this resource',
    icon: Lock,
    color: 'text-gray-500 bg-gray-50 border-gray-200',
    darkColor: 'dark:text-gray-400 dark:bg-gray-950/30 dark:border-gray-800',
  },
};

/**
 * Size configurations
 */
const SIZE_CONFIG = {
  sm: {
    badge: 'px-1.5 py-0.5 text-xs',
    icon: 'h-3 w-3',
  },
  md: {
    badge: 'px-2 py-1 text-sm',
    icon: 'h-4 w-4',
  },
  lg: {
    badge: 'px-3 py-1.5 text-base',
    icon: 'h-5 w-5',
  },
};

/**
 * Permission Scope Label
 *
 * Displays a badge indicating the scope of a permission.
 */
export function ScopeLabel({
  scope,
  resource,
  showDescription = false,
  size = 'md',
}: ScopeLabelProps) {
  const config = SCOPE_CONFIG[scope];
  const sizeConfig = SIZE_CONFIG[size];
  const Icon = config.icon;

  return (
    <div className="inline-flex flex-col gap-1">
      <span
        className={`inline-flex items-center gap-1 rounded-full border font-medium ${sizeConfig.badge} ${config.color} ${config.darkColor}`}
        title={config.description}
      >
        <Icon className={sizeConfig.icon} />
        {config.label}
        {resource && <span className="opacity-75">({resource})</span>}
      </span>
      {showDescription && (
        <span className="text-xs text-muted-foreground pl-1">
          {config.description}
        </span>
      )}
    </div>
  );
}

/**
 * Scope comparison display
 *
 * Shows before/after scope changes.
 */
export function ScopeComparison({
  before,
  after,
}: {
  before: PermissionScope;
  after: PermissionScope;
}) {
  const isUpgrade = (before === 'none' && after !== 'none') || 
                   (before === 'own' && after === 'all');
  const isDowngrade = (after === 'none' && before !== 'none') || 
                     (after === 'own' && before === 'all');

  return (
    <div className="flex items-center gap-2">
      <ScopeLabel scope={before} size="sm" />
      <span className={`text-lg ${
        isUpgrade ? 'text-green-500' : isDowngrade ? 'text-red-500' : 'text-muted-foreground'
      }`}>
        →
      </span>
      <ScopeLabel scope={after} size="sm" />
    </div>
  );
}

/**
 * Scope selector for permission editing
 */
export function ScopeSelector({
  value,
  onChange,
  disabled = false,
  showNone = true,
}: {
  value: PermissionScope;
  onChange: (scope: PermissionScope) => void;
  disabled?: boolean;
  showNone?: boolean;
}) {
  const options: PermissionScope[] = showNone ? ['none', 'own', 'all'] : ['own', 'all'];

  return (
    <div className="flex gap-1 p-1 bg-muted rounded-lg">
      {options.map((scope) => {
        const config = SCOPE_CONFIG[scope];
        const Icon = config.icon;
        const isSelected = value === scope;

        return (
          <button
            key={scope}
            type="button"
            onClick={() => onChange(scope)}
            disabled={disabled}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              isSelected
                ? 'bg-background shadow-sm'
                : 'hover:bg-background/50'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            aria-pressed={isSelected}
          >
            <Icon className="h-4 w-4" />
            {config.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Permission scope info tooltip
 */
export function ScopeInfo({ scope }: { scope: PermissionScope }) {
  const config = SCOPE_CONFIG[scope];

  return (
    <div className="group relative inline-flex">
      <Info className="h-4 w-4 text-muted-foreground cursor-help" />
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-popover border rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
        <p className="text-xs font-medium mb-1">{config.label} Scope</p>
        <p className="text-xs text-muted-foreground">{config.description}</p>
      </div>
    </div>
  );
}

export default ScopeLabel;
