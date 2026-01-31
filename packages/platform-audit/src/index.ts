/**
 * @kameleon/platform-audit
 *
 * Audit event emission and logging for Kameleon Platform
 */

// Emitter
export { AuditEmitter, auditEmitter, emitAuditEvent } from './emitter';
export type { AuditEventHandler } from './emitter';

// Writer (placeholder for worker)
export { writeAuditEvent, writeAuditEventsBatch } from './writer';

// Types
export type { AuditEvent, AuditAction, EntityType } from './types';
export { AuditEventSchema, AUDIT_ACTIONS, ENTITY_TYPES } from './types';
