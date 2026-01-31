'use client';

/**
 * Queue Monitoring Dashboard
 *
 * Admin dashboard for monitoring job queues.
 */

import React, { useState } from 'react';
import { trpc } from '@/lib/trpc';
import {
  Play,
  Pause,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Clock,
  Loader2,
} from 'lucide-react';

interface QueueStats {
  name: string;
  waiting: number;
  active: number;
  completed: number;
  failed: number;
  delayed: number;
  paused: boolean;
}

export function QueueDashboard() {
  const [selectedQueue, setSelectedQueue] = useState<string | null>(null);

  const {
    data: queues,
    isLoading,
    refetch,
    isRefetching,
  } = trpc.jobs.listQueues.useQuery(undefined, {
    refetchInterval: 5000, // Auto-refresh every 5 seconds
  });

  const toggleMutation = trpc.jobs.toggleQueue.useMutation({
    onSuccess: () => refetch(),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Queue Monitor</h2>
          <p className="text-sm text-muted-foreground">
            Real-time job queue status
          </p>
        </div>
        <button
          onClick={() => refetch()}
          disabled={isRefetching}
          className="flex items-center gap-2 px-3 py-1.5 text-sm border rounded-md hover:bg-accent"
        >
          <RefreshCw
            className={`h-4 w-4 ${isRefetching ? 'animate-spin' : ''}`}
          />
          Refresh
        </button>
      </div>

      {/* Queue Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {queues?.map((queue) => (
          <QueueCard
            key={queue.name}
            queue={queue}
            isSelected={selectedQueue === queue.name}
            onSelect={() =>
              setSelectedQueue(
                selectedQueue === queue.name ? null : queue.name
              )
            }
            onToggle={(paused) =>
              toggleMutation.mutate({ queueName: queue.name, paused })
            }
            isToggling={toggleMutation.isPending}
          />
        ))}
      </div>

      {/* Selected Queue Details */}
      {selectedQueue && (
        <QueueDetails
          queueName={selectedQueue}
          onClose={() => setSelectedQueue(null)}
        />
      )}
    </div>
  );
}

/**
 * Individual queue card
 */
function QueueCard({
  queue,
  isSelected,
  onSelect,
  onToggle,
  isToggling,
}: {
  queue: QueueStats;
  isSelected: boolean;
  onSelect: () => void;
  onToggle: (paused: boolean) => void;
  isToggling: boolean;
}) {
  const totalPending = queue.waiting + queue.active + queue.delayed;
  const hasIssues = queue.failed > 0;

  return (
    <div
      className={`p-4 border rounded-lg cursor-pointer transition-all ${
        isSelected ? 'ring-2 ring-primary border-primary' : 'hover:border-primary/50'
      } ${queue.paused ? 'opacity-60' : ''}`}
      onClick={onSelect}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div
            className={`w-2 h-2 rounded-full ${
              queue.paused
                ? 'bg-yellow-500'
                : hasIssues
                ? 'bg-red-500'
                : queue.active > 0
                ? 'bg-green-500 animate-pulse'
                : 'bg-gray-400'
            }`}
          />
          <span className="font-medium text-sm truncate" title={queue.name}>
            {formatQueueName(queue.name)}
          </span>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggle(!queue.paused);
          }}
          disabled={isToggling}
          className="p-1 hover:bg-accent rounded"
          title={queue.paused ? 'Resume queue' : 'Pause queue'}
        >
          {isToggling ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : queue.paused ? (
            <Play className="h-4 w-4 text-green-600" />
          ) : (
            <Pause className="h-4 w-4 text-yellow-600" />
          )}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-2 text-sm">
        <StatItem
          icon={<Clock className="h-3 w-3" />}
          label="Waiting"
          value={queue.waiting}
        />
        <StatItem
          icon={<Loader2 className="h-3 w-3" />}
          label="Active"
          value={queue.active}
          highlight={queue.active > 0}
        />
        <StatItem
          icon={<CheckCircle className="h-3 w-3" />}
          label="Done"
          value={queue.completed}
          color="text-green-600"
        />
        <StatItem
          icon={<AlertCircle className="h-3 w-3" />}
          label="Failed"
          value={queue.failed}
          color={queue.failed > 0 ? 'text-red-600' : undefined}
        />
      </div>

      {/* Footer */}
      {totalPending > 0 && (
        <div className="mt-3 pt-3 border-t text-xs text-muted-foreground">
          {totalPending} job{totalPending !== 1 ? 's' : ''} pending
        </div>
      )}
    </div>
  );
}

/**
 * Stat item
 */
function StatItem({
  icon,
  label,
  value,
  color,
  highlight,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  color?: string;
  highlight?: boolean;
}) {
  return (
    <div className={`flex items-center gap-1.5 ${color || 'text-muted-foreground'}`}>
      {icon}
      <span>{label}:</span>
      <span className={`font-medium ${highlight ? 'text-foreground' : ''}`}>
        {value.toLocaleString()}
      </span>
    </div>
  );
}

/**
 * Queue details panel
 */
function QueueDetails({
  queueName,
  onClose,
}: {
  queueName: string;
  onClose: () => void;
}) {
  const { data: stats } = trpc.jobs.getQueueStats.useQuery(
    { queueName },
    { refetchInterval: 2000 }
  );

  return (
    <div className="border rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold">{formatQueueName(queueName)} Details</h3>
        <button
          onClick={onClose}
          className="text-muted-foreground hover:text-foreground"
        >
          ✕
        </button>
      </div>

      {stats && (
        <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
          <DetailCard label="Waiting" value={stats.waiting} />
          <DetailCard label="Active" value={stats.active} />
          <DetailCard label="Delayed" value={stats.delayed} />
          <DetailCard label="Completed" value={stats.completed} color="text-green-600" />
          <DetailCard label="Failed" value={stats.failed} color="text-red-600" />
          <DetailCard
            label="Status"
            value={stats.paused ? 'Paused' : 'Running'}
            color={stats.paused ? 'text-yellow-600' : 'text-green-600'}
          />
        </div>
      )}
    </div>
  );
}

function DetailCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number | string;
  color?: string;
}) {
  return (
    <div className="text-center p-3 bg-muted/50 rounded-lg">
      <div className={`text-2xl font-bold ${color || ''}`}>
        {typeof value === 'number' ? value.toLocaleString() : value}
      </div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

/**
 * Format queue name for display
 */
function formatQueueName(name: string): string {
  // Remove env prefix (dev:, stg:, prod:)
  const cleanName = name.replace(/^(dev|stg|prod):/, '');
  // Capitalize
  return cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
}

export default QueueDashboard;
