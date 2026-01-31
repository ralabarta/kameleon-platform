'use client';

/**
 * Project Form Component
 *
 * Create/Edit project modal form.
 */

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { trpc } from '@/lib/trpc';
import { X, Loader2 } from 'lucide-react';

interface ProjectFormProps {
  projectId: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function ProjectForm({ projectId, onClose, onSuccess }: ProjectFormProps) {
  const t = useTranslations('projects');
  const isEdit = !!projectId;

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [codePrefix, setCodePrefix] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [timezone, setTimezone] = useState('UTC');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Fetch existing project for edit mode
  const { data: project, isLoading: isLoadingProject } = trpc.projects.getById.useQuery(
    { projectId: projectId! },
    { enabled: isEdit }
  );

  // Mutations
  const createMutation = trpc.projects.create.useMutation({
    onSuccess: () => {
      onSuccess();
    },
    onError: (error) => {
      if (error.message.includes('code prefix')) {
        setErrors({ codePrefix: t('form.errors.codePrefixExists') });
      } else {
        setErrors({ general: error.message });
      }
    },
  });

  const updateMutation = trpc.projects.update.useMutation({
    onSuccess: () => {
      onSuccess();
    },
    onError: (error) => {
      setErrors({ general: error.message });
    },
  });

  // Populate form for edit mode
  useEffect(() => {
    if (project) {
      setName(project.name);
      setDescription(project.description || '');
      setCodePrefix(project.codePrefix);
      setCurrency(project.currency);
      setTimezone(project.timezone);
      setStartDate(
        project.startDate ? new Date(project.startDate).toISOString().split('T')[0] : ''
      );
      setEndDate(project.endDate ? new Date(project.endDate).toISOString().split('T')[0] : '');
    }
  }, [project]);

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!name.trim()) {
      newErrors.name = t('form.errors.nameRequired');
    }

    if (!codePrefix.trim()) {
      newErrors.codePrefix = t('form.errors.codePrefixRequired');
    } else if (!/^[A-Za-z]{2,10}$/.test(codePrefix)) {
      newErrors.codePrefix = t('form.errors.codePrefixFormat');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    if (isEdit) {
      updateMutation.mutate({
        projectId: projectId!,
        name,
        description: description || undefined,
        currency,
        timezone,
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
      });
    } else {
      createMutation.mutate({
        name,
        description: description || undefined,
        codePrefix: codePrefix.toUpperCase(),
        currency,
        timezone,
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
      });
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-background border rounded-lg shadow-xl w-full max-w-md mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">
            {isEdit ? t('form.titleEdit') : t('form.titleCreate')}
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-accent rounded">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        {isEdit && isLoadingProject ? (
          <div className="flex items-center justify-center p-8">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-4 space-y-4">
            {/* General Error */}
            {errors.general && (
              <div className="p-3 text-sm text-destructive bg-destructive/10 rounded-md">
                {errors.general}
              </div>
            )}

            {/* Name */}
            <div>
              <label className="block text-sm font-medium mb-1">{t('form.name')} *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={`w-full px-3 py-2 border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 ${
                  errors.name ? 'border-destructive' : ''
                }`}
                placeholder={t('form.namePlaceholder')}
              />
              {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
            </div>

            {/* Code Prefix */}
            <div>
              <label className="block text-sm font-medium mb-1">{t('form.codePrefix')} *</label>
              <input
                type="text"
                value={codePrefix}
                onChange={(e) => setCodePrefix(e.target.value.toUpperCase())}
                disabled={isEdit}
                maxLength={10}
                className={`w-full px-3 py-2 border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 font-mono ${
                  errors.codePrefix ? 'border-destructive' : ''
                } ${isEdit ? 'bg-muted cursor-not-allowed' : ''}`}
                placeholder="PROJ"
              />
              <p className="text-xs text-muted-foreground mt-1">{t('form.codePrefixHint')}</p>
              {errors.codePrefix && (
                <p className="text-xs text-destructive mt-1">{errors.codePrefix}</p>
              )}
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium mb-1">{t('form.description')}</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                placeholder={t('form.descriptionPlaceholder')}
              />
            </div>

            {/* Currency & Timezone */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">{t('form.currency')}</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="MXN">MXN ($)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t('form.timezone')}</label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                >
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">Eastern (US)</option>
                  <option value="America/Chicago">Central (US)</option>
                  <option value="America/Denver">Mountain (US)</option>
                  <option value="America/Los_Angeles">Pacific (US)</option>
                  <option value="Europe/London">London</option>
                  <option value="Europe/Paris">Paris</option>
                  <option value="Europe/Madrid">Madrid</option>
                  <option value="America/Mexico_City">Mexico City</option>
                </select>
              </div>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">{t('form.startDate')}</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t('form.endDate')}</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2 pt-4 border-t">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm border rounded-md hover:bg-accent"
              >
                {t('form.cancel')}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {isEdit ? t('form.save') : t('form.create')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
