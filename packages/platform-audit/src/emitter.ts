/**
 * Audit Event Emitter
 *
 * Emits audit events for critical actions.
 * Events are processed asynchronously by the worker to avoid blocking API requests.
 */

import { AuditEvent } from '@kameleon/platform-types';

/**
 * Event handler type
 */
export type AuditEventHandler = (event: AuditEvent) => Promise<void> | void;

/**
 * Audit emitter class
 *
 * This is a simple in-memory event emitter.
 * In production, events will be queued to BullMQ for async processing.
 */
export class AuditEmitter {
  private handlers: AuditEventHandler[] = [];

  /**
   * Register an event handler
   *
   * @param handler - Function to call when event is emitted
   */
  on(handler: AuditEventHandler): void {
    this.handlers.push(handler);
  }

  /**
   * Remove an event handler
   *
   * @param handler - Handler to remove
   */
  off(handler: AuditEventHandler): void {
    this.handlers = this.handlers.filter((h) => h !== handler);
  }

  /**
   * Emit an audit event
   *
   * In development, this calls handlers directly.
   * In production, this will queue the event to BullMQ.
   *
   * @param event - Audit event to emit
   */
  async emit(event: AuditEvent): Promise<void> {
    // Validate event has required fields
    if (!event.tenantId) {
      throw new Error('Audit event must have tenantId');
    }
    if (!event.action) {
      throw new Error('Audit event must have action');
    }
    if (!event.entityType) {
      throw new Error('Audit event must have entityType');
    }
    if (!event.requestId) {
      throw new Error('Audit event must have requestId');
    }

    // Call all handlers (in production, this would queue to BullMQ)
    await Promise.all(this.handlers.map((handler) => handler(event)));
  }

  /**
   * Clear all handlers (for testing)
   */
  clearHandlers(): void {
    this.handlers = [];
  }
}

/**
 * Global audit emitter instance
 */
export const auditEmitter = new AuditEmitter();

/**
 * Helper function to emit an audit event
 *
 * @param event - Audit event to emit
 */
export async function emitAuditEvent(event: AuditEvent): Promise<void> {
  await auditEmitter.emit(event);
}
