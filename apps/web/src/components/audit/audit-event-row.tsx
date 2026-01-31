/**
 * Audit Event Row Component
 *
 * Displays a single audit log entry in the table.
 */

'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import clsx from 'clsx';

interface AuditLog {
  id: string;
  userId: string | null;
  userName: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  before: any;
  after: any;
  requestId: string;
  ipAddress: string | null;
  createdAt: Date;
}

interface AuditEventRowProps {
  log: AuditLog;
}

// Action color mapping
const actionColors: Record<string, string> = {
  created: 'bg-green-100 text-green-800',
  updated: 'bg-blue-100 text-blue-800',
  deleted: 'bg-red-100 text-red-800',
  enabled: 'bg-purple-100 text-purple-800',
  disabled: 'bg-gray-100 text-gray-800',
  invited: 'bg-yellow-100 text-yellow-800',
  activated: 'bg-green-100 text-green-800',
  suspended: 'bg-red-100 text-red-800',
  assigned: 'bg-blue-100 text-blue-800',
  revoked: 'bg-orange-100 text-orange-800',
  changed: 'bg-indigo-100 text-indigo-800',
};

function getActionColor(action: string): string {
  const actionPart = action.split('.').pop() || '';
  return actionColors[actionPart] || 'bg-gray-100 text-gray-800';
}

function formatAction(action: string): string {
  const parts = action.split('.');
  return parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' › ');
}

export function AuditEventRow({ log }: AuditEventRowProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const hasChanges = log.before || log.after;

  return (
    <>
      <tr className="hover:bg-muted/20">
        <td className="px-6 py-4 text-sm text-muted-foreground whitespace-nowrap">
          {new Date(log.createdAt).toLocaleString()}
        </td>
        <td className="px-6 py-4">
          <span className="text-sm font-medium">
            {log.userName || 'System'}
          </span>
        </td>
        <td className="px-6 py-4">
          <span
            className={clsx(
              'inline-block px-2 py-1 text-xs font-medium rounded-full',
              getActionColor(log.action)
            )}
          >
            {formatAction(log.action)}
          </span>
        </td>
        <td className="px-6 py-4">
          <span className="text-sm">{log.entityType}</span>
          {log.entityId && (
            <span className="text-xs text-muted-foreground ml-2">
              {log.entityId.slice(0, 8)}...
            </span>
          )}
        </td>
        <td className="px-6 py-4">
          {hasChanges ? (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center gap-1 text-sm text-primary hover:underline"
            >
              {isExpanded ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
              View Changes
            </button>
          ) : (
            <span className="text-sm text-muted-foreground">-</span>
          )}
        </td>
      </tr>

      {/* Expanded details */}
      {isExpanded && hasChanges && (
        <tr className="bg-muted/20">
          <td colSpan={5} className="px-6 py-4">
            <div className="grid grid-cols-2 gap-4">
              {/* Before */}
              {log.before && (
                <div>
                  <p className="text-sm font-medium mb-2 text-red-600">Before</p>
                  <pre className="text-xs bg-red-50 p-3 rounded-md overflow-auto max-h-40">
                    {JSON.stringify(log.before, null, 2)}
                  </pre>
                </div>
              )}

              {/* After */}
              {log.after && (
                <div>
                  <p className="text-sm font-medium mb-2 text-green-600">After</p>
                  <pre className="text-xs bg-green-50 p-3 rounded-md overflow-auto max-h-40">
                    {JSON.stringify(log.after, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            {/* Metadata */}
            <div className="mt-4 flex gap-4 text-xs text-muted-foreground">
              <span>Request: {log.requestId}</span>
              {log.ipAddress && <span>IP: {log.ipAddress}</span>}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
