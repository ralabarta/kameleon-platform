/**
 * Module Card Component
 *
 * Displays a module with enable/disable toggle.
 */

'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import * as Icons from 'lucide-react';
import clsx from 'clsx';

interface Module {
  key: string;
  name: string;
  description: string;
  status: string;
  icon: string;
  route?: string;
  isCore: boolean;
  isEnabled: boolean;
  isAvailableInPlan: boolean;
}

interface ModuleCardProps {
  module: Module;
  onToggle: () => void;
}

// Icon component helper
function ModuleIcon({ name, className }: { name: string; className?: string }) {
  const IconComponent = (Icons as any)[name] || Icons.Box;
  return <IconComponent className={className} />;
}

export function ModuleCard({ module, onToggle }: ModuleCardProps) {
  const [isToggling, setIsToggling] = useState(false);

  const enableModule = trpc.modules.enable.useMutation({
    onSuccess: () => {
      toast.success(`${module.name} enabled`);
      onToggle();
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to enable module');
    },
    onSettled: () => setIsToggling(false),
  });

  const disableModule = trpc.modules.disable.useMutation({
    onSuccess: () => {
      toast.success(`${module.name} disabled`);
      onToggle();
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to disable module');
    },
    onSettled: () => setIsToggling(false),
  });

  const handleToggle = () => {
    if (module.isCore) {
      toast.info('Core modules cannot be disabled');
      return;
    }

    if (!module.isAvailableInPlan && !module.isEnabled) {
      toast.error('This module is not available in your plan. Please upgrade.');
      return;
    }

    setIsToggling(true);
    if (module.isEnabled) {
      disableModule.mutate({ moduleKey: module.key });
    } else {
      enableModule.mutate({ moduleKey: module.key });
    }
  };

  const statusBadge = {
    active: null,
    beta: { text: 'Beta', class: 'bg-purple-100 text-purple-700' },
    deprecated: { text: 'Deprecated', class: 'bg-red-100 text-red-700' },
    coming_soon: { text: 'Coming Soon', class: 'bg-blue-100 text-blue-700' },
  }[module.status];

  const isDisabled = module.isCore || !module.isAvailableInPlan;

  return (
    <div
      className={clsx(
        'border rounded-lg p-4 transition-all',
        module.isEnabled
          ? 'border-primary bg-primary/5'
          : 'border-border bg-card',
        !module.isAvailableInPlan && !module.isEnabled && 'opacity-60'
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3">
          <div
            className={clsx(
              'p-2 rounded-lg',
              module.isEnabled ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
            )}
          >
            <ModuleIcon name={module.icon} className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold">{module.name}</h3>
              {module.isCore && (
                <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full">
                  Core
                </span>
              )}
              {statusBadge && (
                <span className={clsx('text-xs px-2 py-0.5 rounded-full', statusBadge.class)}>
                  {statusBadge.text}
                </span>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {module.description}
            </p>
          </div>
        </div>

        {/* Toggle Switch */}
        <button
          onClick={handleToggle}
          disabled={isToggling || isDisabled}
          className={clsx(
            'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2',
            module.isEnabled ? 'bg-primary' : 'bg-muted',
            (isToggling || isDisabled) && 'cursor-not-allowed opacity-50'
          )}
          role="switch"
          aria-checked={module.isEnabled}
          aria-label={`Toggle ${module.name}`}
        >
          <span
            className={clsx(
              'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out',
              module.isEnabled ? 'translate-x-5' : 'translate-x-0'
            )}
          />
        </button>
      </div>

      {/* Upgrade prompt */}
      {!module.isAvailableInPlan && !module.isEnabled && (
        <div className="mt-3 p-2 bg-amber-50 border border-amber-200 rounded text-sm text-amber-800">
          <Icons.Lock className="h-4 w-4 inline-block mr-1" />
          Upgrade your plan to enable this module
        </div>
      )}
    </div>
  );
}
