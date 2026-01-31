'use client';

/**
 * Backup Section Component
 *
 * Provides UI for database backup management in Platform Settings.
 * Features: manual backup, scheduling, backup list, download, delete.
 */

import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import {
  Database,
  Download,
  Trash2,
  Clock,
  Check,
  X,
  Loader2,
  AlertCircle,
  Calendar,
  HardDrive,
  Play,
  RefreshCw,
  Shield,
  ShieldCheck,
} from 'lucide-react';

export function BackupSection() {
  const t = useTranslations('superadmin');
  const [showScheduleConfig, setShowScheduleConfig] = useState(false);
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState('daily');
  const [customCron, setCustomCron] = useState('0 2 * * *');
  const [retentionDays, setRetentionDays] = useState(30);

  // Queries
  const { data: backups, isLoading: backupsLoading, refetch: refetchBackups } = trpc.backup.list.useQuery({ pageSize: 10 });
  const { data: schedule, refetch: refetchSchedule } = trpc.backup.getSchedule.useQuery();
  const { data: presets } = trpc.backup.getSchedulePresets.useQuery();
  const { data: stats } = trpc.backup.getStats.useQuery();

  // Mutations
  const createBackup = trpc.backup.create.useMutation({
    onSuccess: () => {
      toast.success(t('settings.backup.createSuccess') || 'Backup created successfully');
      refetchBackups();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteBackup = trpc.backup.delete.useMutation({
    onSuccess: () => {
      toast.success(t('settings.backup.deleteSuccess') || 'Backup deleted');
      refetchBackups();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateSchedule = trpc.backup.updateSchedule.useMutation({
    onSuccess: () => {
      toast.success(t('settings.backup.scheduleUpdated') || 'Schedule updated');
      setShowScheduleConfig(false);
      refetchSchedule();
    },
    onError: (err) => toast.error(err.message),
  });

  const runCleanup = trpc.backup.runCleanup.useMutation({
    onSuccess: (data) => {
      toast.success((t('settings.backup.cleanupSuccess') || 'Cleanup complete') + `: ${data.deleted} backups deleted`);
      refetchBackups();
    },
    onError: (err) => toast.error(err.message),
  });

  const verifyBackup = trpc.backup.verify.useMutation({
    onSuccess: (data) => {
      if (data.valid) {
        toast.success(data.message);
      } else {
        toast.error(data.message);
      }
    },
    onError: (err) => toast.error(err.message),
  });

  // Initialize schedule form when data loads
  useState(() => {
    if (schedule) {
      setScheduleEnabled(schedule.enabled);
      setCustomCron(schedule.cronExpression);
      setRetentionDays(schedule.retentionDays);
    }
  });

  const handleCreateBackup = () => {
    createBackup.mutate();
  };

  const handleDeleteBackup = (id: string, filename: string) => {
    if (confirm(`Delete backup "${filename}"? This cannot be undone.`)) {
      deleteBackup.mutate({ id });
    }
  };

  const handleSaveSchedule = () => {
    const cronToUse = selectedPreset === 'custom' 
      ? customCron 
      : presets?.find(p => p.key === selectedPreset)?.cron || '0 2 * * *';

    updateSchedule.mutate({
      enabled: scheduleEnabled,
      cronExpression: cronToUse,
      retentionDays,
    });
  };

  const formatBytes = (bytes: number | bigint | null) => {
    if (!bytes) return '0 B';
    const b = Number(bytes);
    if (b === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(b) / Math.log(k));
    return parseFloat((b / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (date: Date | string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleString();
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs dark:bg-green-900/30 dark:text-green-400">
            <Check className="h-3 w-3" /> Completed
          </span>
        );
      case 'running':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs dark:bg-blue-900/30 dark:text-blue-400">
            <Loader2 className="h-3 w-3 animate-spin" /> Running
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs dark:bg-red-900/30 dark:text-red-400">
            <X className="h-3 w-3" /> Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs dark:bg-gray-900/30 dark:text-gray-400">
            <Clock className="h-3 w-3" /> {status}
          </span>
        );
    }
  };

  return (
    <div className="bg-card border rounded-lg">
      <div className="p-4 border-b flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Database className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">{t('settings.backup.title') || 'Database Backups'}</h2>
        </div>
        <button
          onClick={handleCreateBackup}
          disabled={createBackup.isPending}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
        >
          {createBackup.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Play className="h-4 w-4" />
          )}
          {t('settings.backup.createBackup') || 'Create Backup'}
        </button>
      </div>

      <div className="p-6 space-y-6">
        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
                <Database className="h-4 w-4" />
                {t('settings.backup.totalBackups') || 'Total Backups'}
              </div>
              <p className="text-2xl font-bold">{stats.totalBackups}</p>
            </div>
            <div className="p-4 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
                <Check className="h-4 w-4" />
                {t('settings.backup.successful') || 'Successful'}
              </div>
              <p className="text-2xl font-bold text-green-600">{stats.completedBackups}</p>
            </div>
            <div className="p-4 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
                <HardDrive className="h-4 w-4" />
                {t('settings.backup.totalSize') || 'Total Size'}
              </div>
              <p className="text-2xl font-bold">{stats.totalSizeFormatted}</p>
            </div>
            <div className="p-4 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
                <Clock className="h-4 w-4" />
                {t('settings.backup.lastBackup') || 'Last Backup'}
              </div>
              <p className="text-sm font-medium">
                {stats.lastBackup ? formatDate(stats.lastBackup) : 'Never'}
              </p>
            </div>
          </div>
        )}

        {/* Schedule Configuration */}
        <div className="p-4 border rounded-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              <h3 className="font-medium">{t('settings.backup.schedule') || 'Backup Schedule'}</h3>
              {schedule?.enabled && (
                <span className="px-2 py-0.5 text-xs bg-green-100 text-green-700 rounded-full dark:bg-green-900/30 dark:text-green-400">
                  Active
                </span>
              )}
            </div>
            <button
              onClick={() => setShowScheduleConfig(!showScheduleConfig)}
              className="text-sm text-primary hover:underline"
            >
              {showScheduleConfig ? 'Cancel' : 'Configure'}
            </button>
          </div>

          {schedule && !showScheduleConfig && (
            <div className="text-sm text-muted-foreground">
              <p><strong>Status:</strong> {schedule.enabled ? 'Enabled' : 'Disabled'}</p>
              {schedule.enabled && (
                <>
                  <p><strong>Schedule:</strong> {schedule.cronExpression}</p>
                  <p><strong>Retention:</strong> {schedule.retentionDays} days</p>
                  <p><strong>Next run:</strong> {formatDate(schedule.nextRunAt)}</p>
                </>
              )}
            </div>
          )}

          {showScheduleConfig && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="scheduleEnabled"
                  checked={scheduleEnabled}
                  onChange={(e) => setScheduleEnabled(e.target.checked)}
                  className="rounded"
                />
                <label htmlFor="scheduleEnabled" className="text-sm">
                  {t('settings.backup.enableSchedule') || 'Enable automatic backups'}
                </label>
              </div>

              {scheduleEnabled && (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      {t('settings.backup.frequency') || 'Frequency'}
                    </label>
                    <select
                      value={selectedPreset}
                      onChange={(e) => setSelectedPreset(e.target.value)}
                      className="w-full px-3 py-2 border rounded-md bg-background"
                    >
                      {presets?.map((preset) => (
                        <option key={preset.key} value={preset.key}>
                          {preset.label}
                        </option>
                      ))}
                      <option value="custom">Custom (cron)</option>
                    </select>
                  </div>

                  {selectedPreset === 'custom' && (
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Cron Expression
                      </label>
                      <input
                        type="text"
                        value={customCron}
                        onChange={(e) => setCustomCron(e.target.value)}
                        className="w-full px-3 py-2 border rounded-md bg-background font-mono text-sm"
                        placeholder="0 2 * * *"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Format: minute hour day month weekday
                      </p>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium mb-1">
                      {t('settings.backup.retention') || 'Retention Period (days)'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={365}
                      value={retentionDays}
                      onChange={(e) => setRetentionDays(parseInt(e.target.value) || 30)}
                      className="w-full px-3 py-2 border rounded-md bg-background"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Backups older than this will be automatically deleted
                    </p>
                  </div>
                </>
              )}

              <div className="flex gap-2">
                <button
                  onClick={handleSaveSchedule}
                  disabled={updateSchedule.isPending}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
                >
                  {updateSchedule.isPending ? 'Saving...' : 'Save Schedule'}
                </button>
                <button
                  onClick={() => runCleanup.mutate({})}
                  disabled={runCleanup.isPending}
                  className="px-4 py-2 border rounded-md hover:bg-accent flex items-center gap-2"
                >
                  <RefreshCw className={`h-4 w-4 ${runCleanup.isPending ? 'animate-spin' : ''}`} />
                  Run Cleanup Now
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Backup List */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium">{t('settings.backup.recentBackups') || 'Recent Backups'}</h3>
            <button
              onClick={() => refetchBackups()}
              className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1"
            >
              <RefreshCw className="h-3 w-3" /> Refresh
            </button>
          </div>

          <div className="border rounded-lg">
            <div className="table-responsive">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-4 py-2 text-left text-sm font-medium">Filename</th>
                  <th className="px-4 py-2 text-left text-sm font-medium">Type</th>
                  <th className="px-4 py-2 text-left text-sm font-medium">Size</th>
                  <th className="px-4 py-2 text-left text-sm font-medium">Status</th>
                  <th className="px-4 py-2 text-left text-sm font-medium">Created</th>
                  <th className="px-4 py-2 text-left text-sm font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {backupsLoading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                    </td>
                  </tr>
                ) : !backups?.data?.length ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                      <Database className="h-10 w-10 mx-auto mb-2 opacity-50" />
                      <p>No backups yet</p>
                      <p className="text-sm">Click &quot;Create Backup&quot; to create your first backup</p>
                    </td>
                  </tr>
                ) : (
                  backups.data.map((backup) => (
                    <tr key={backup.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <span className="font-mono text-sm">{backup.filename}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-1 rounded ${
                          backup.type === 'scheduled' 
                            ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
                            : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                        }`}>
                          {backup.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {formatBytes(backup.size)}
                      </td>
                      <td className="px-4 py-3">
                        {getStatusBadge(backup.status)}
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">
                        {formatDate(backup.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {backup.status === 'completed' && (
                            <>
                              <button
                                onClick={() => verifyBackup.mutate({ id: backup.id })}
                                disabled={verifyBackup.isPending}
                                className="p-1.5 hover:bg-accent rounded text-green-600"
                                title="Verify Integrity"
                              >
                                {verifyBackup.isPending ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <ShieldCheck className="h-4 w-4" />
                                )}
                              </button>
                              <a
                                href={`/api/backup/download/${backup.id}`}
                                className="p-1.5 hover:bg-accent rounded text-blue-600"
                                title="Download"
                              >
                                <Download className="h-4 w-4" />
                              </a>
                            </>
                          )}
                          {'isEncrypted' in backup && backup.isEncrypted && (
                            <span className="p-1.5 text-purple-600" title="Encrypted">
                              <Shield className="h-4 w-4" />
                            </span>
                          )}
                          {backup.status === 'failed' && backup.error && (
                            <button
                              onClick={() => toast.error(backup.error || 'Unknown error')}
                              className="p-1.5 hover:bg-accent rounded text-orange-600"
                              title="View Error"
                            >
                              <AlertCircle className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteBackup(backup.id, backup.filename)}
                            className="p-1.5 hover:bg-red-100 text-red-600 rounded dark:hover:bg-red-900/30"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
