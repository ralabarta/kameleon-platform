/**
 * Worker tRPC Caller
 *
 * Allows worker to call internal tRPC procedures.
 * Provides context injection without going through HTTP.
 */

import { prisma } from '@kameleon/db';
import { appRouter, type AppRouter } from '@kameleon/api/src/router';
import type { Context } from '@kameleon/api/src/trpc';

/**
 * System user for worker context
 */
const SYSTEM_USER = {
  id: 'system',
  email: 'system@kameleon.internal',
  name: 'System',
};

/**
 * Create worker context
 *
 * Creates a tRPC context for worker operations.
 */
function createWorkerContext(options?: {
  tenantId?: string;
  tenantSlug?: string;
  userId?: string;
}): Context {
  const context: Context = {
    user: options?.userId
      ? { id: options.userId, email: '', name: '' }
      : SYSTEM_USER,
    tenant: options?.tenantId
      ? { tenantId: options.tenantId, tenantSlug: options?.tenantSlug || '' }
      : null,
    requestId: `worker-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    ip: '127.0.0.1',
  };

  return context;
}

/**
 * Create tRPC caller for worker
 *
 * Returns a caller that can invoke tRPC procedures directly.
 */
export function createWorkerCaller(options?: {
  tenantId?: string;
  tenantSlug?: string;
  userId?: string;
}) {
  const ctx = createWorkerContext(options);
  return appRouter.createCaller(ctx);
}

/**
 * Worker procedure types
 */
type Caller = ReturnType<typeof appRouter.createCaller>;

/**
 * Execute tRPC procedure from worker
 *
 * Wrapper with error handling and logging.
 */
export async function executeWorkerProcedure<T>(
  procedure: (caller: Caller) => Promise<T>,
  options?: {
    tenantId?: string;
    tenantSlug?: string;
    userId?: string;
    jobId?: string;
  }
): Promise<T> {
  const caller = createWorkerCaller(options);

  try {
    const result = await procedure(caller);

    console.log('[WorkerCaller] Procedure executed successfully', {
      jobId: options?.jobId,
      tenantId: options?.tenantId,
    });

    return result;
  } catch (error) {
    console.error('[WorkerCaller] Procedure failed', {
      jobId: options?.jobId,
      tenantId: options?.tenantId,
      error: error instanceof Error ? error.message : error,
    });
    throw error;
  }
}

/**
 * Emit audit event from worker
 *
 * Convenience method for emitting audit events.
 */
export async function emitWorkerAuditEvent(options: {
  tenantId: string;
  action: string;
  entityType: string;
  entityId?: string;
  before?: unknown;
  after?: unknown;
  requestId?: string;
}): Promise<void> {
  const { tenantId, action, entityType, entityId, before, after, requestId } = options;

  await prisma.auditLog.create({
    data: {
      tenantId,
      userId: SYSTEM_USER.id,
      action,
      entityType,
      entityId: entityId || null,
      before: before ? JSON.parse(JSON.stringify(before)) : null,
      after: after ? JSON.parse(JSON.stringify(after)) : null,
      requestId: requestId || `worker-${Date.now()}`,
      timestamp: new Date(),
    },
  });

  console.log('[WorkerAudit] Event emitted', {
    tenantId,
    action,
    entityType,
    entityId,
  });
}

/**
 * Pre-defined worker operations
 */
export const workerOperations = {
  /**
   * Get tenant details for job context
   */
  async getTenant(tenantId: string) {
    const caller = createWorkerCaller({ tenantId });
    return caller.tenant.getCurrent();
  },

  /**
   * Get user details
   */
  async getUser(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
      },
    });
  },

  /**
   * Update job-related entity status
   */
  async updateEntityStatus(params: {
    model: 'membership' | 'role';
    id: string;
    status: string;
    tenantId: string;
  }) {
    const { model, id, status, tenantId } = params;

    if (model === 'membership') {
      await prisma.membership.update({
        where: { id },
        data: { status: status as any },
      });
    }

    // Emit audit event
    await emitWorkerAuditEvent({
      tenantId,
      action: `${model}.status_updated`,
      entityType: model,
      entityId: id,
      after: { status },
    });
  },
};

export default {
  createWorkerCaller,
  executeWorkerProcedure,
  emitWorkerAuditEvent,
  workerOperations,
};
