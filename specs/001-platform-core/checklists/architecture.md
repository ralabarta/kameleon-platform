# Architecture Checklist: Platform Core

**Purpose**: Validate architectural decisions and design patterns for Platform Core
**Created**: 2025-12-12
**Updated**: 2025-12-12
**Feature**: [spec.md](../spec.md)

## Constitution Compliance

- [x] Multi-tenant isolation by design (Principle I): all entities have `tenant_id`
- [x] Pluggable AuthN / Owned AuthZ (Principle II): auth provider abstracted, permissions in domain
- [x] Modules as independent units (Principle III): core doesn't depend on business modules
- [x] Internal API first (Principle IV): tRPC used, REST/OpenAPI future-compatible
- [x] Security by default (Principle V): fail-closed, explicit permissions
- [x] Observability from day 1 (Principle VI): structured logging with context

## Monorepo Structure

- [x] `apps/web` - Next.js UI application
- [x] `apps/api` - tRPC API server (separate from Next.js)
- [x] `apps/worker` - BullMQ job processor
- [x] `packages/db` - Prisma schema and migrations
- [x] `packages/platform-types` - Shared types, DTOs, permission catalog
- [x] `packages/platform-tenancy` - Tenant resolution and context
- [x] `packages/platform-authz` - RBAC helpers and policy engine
- [x] `packages/platform-audit` - Audit event emission and storage
- [x] Dependency direction: apps → packages (never reverse)
- [x] Shared code lives in packages, not duplicated across apps

## Database Schema Design

- [x] All business tables include `tenant_id UUID NOT NULL`
- [x] Composite indexes: `(tenant_id, id)`, `(tenant_id, created_at)` on all tables
- [x] UUIDs used for all primary keys (not auto-increment integers)
- [x] Foreign keys properly defined with ON DELETE CASCADE/RESTRICT
- [x] Enum types used for status fields (invited/active/suspended)
- [x] Timestamps: `created_at`, `updated_at` on appropriate tables
- [x] Soft deletes considered where data retention required (soft-delete.ts)
- [x] Junction tables for many-to-many (RolePermission, etc.)
- [x] Prisma schema organized by domain (platform)
- [x] Migration strategy: one migration per logical change

## Tenant Context & Resolution

- [x] Tenant resolution middleware runs before all route handlers
- [x] Primary resolution: subdomain extraction from request host
- [x] Secondary resolution: `X-Tenant-Slug` header (testing only)
- [x] Tenant context stored in request-scoped object (not global)
- [x] Tenant context includes: `tenantId`, `tenantSlug`, optional `plan`
- [x] Failed resolution returns 400/404 before touching database
- [x] Tenant context passed to all service/repository layers
- [x] No database queries execute without tenant context
- [x] Tenant-aware database client/repository pattern enforced
- [x] Worker jobs receive tenant context from queue payload

## Authentication Architecture

- [x] Auth provider abstraction layer (interface/contract)
- [x] Session storage strategy defined (database)
- [x] Session includes: `userId`, `email`, optional `tenantIds[]`
- [x] Login flow: validate credentials → create session → set cookie
- [x] Logout flow: invalidate session → clear cookie
- [x] Session middleware populates `ctx.user` on every request
- [x] Password hashing delegated to auth library (bcrypt)
- [ ] "Remember me" uses separate long-lived token (not implemented)
- [x] Session expiry enforced on both client and server
- [x] Auth state synchronized between backend and frontend

## Authorization (RBAC) Architecture

- [x] Permission catalog centralized in `packages/platform-types`
- [x] Permission format: `{module}.{resource}.{action}` (scope separate)
- [x] Roles scoped to tenant (not global)
- [x] RolePermission junction table for many-to-many
- [x] Permission check helper: `requirePermission(permission)`
- [x] Scope evaluation: `own` (owner check), `all` (any in tenant), `team` (reserved)
- [x] tRPC procedures use `permissionProcedure` middleware
- [x] Permission denial throws FORBIDDEN error (not silent fail)
- [x] No hardcoded admin checks (admins modeled as roles with broad permissions)
- [ ] Permission cache strategy defined (not implemented - direct DB queries)

## Module System Architecture

- [x] TenantModule entity tracks enabled modules per tenant
- [x] Module manifest defines: `moduleKey`, permissions, routes, endpoints
- [x] Core provides platform services (tenancy, authz, audit)
- [ ] Modules register themselves at runtime (plugin pattern) - static for MVP
- [x] Module enablement checked before route access
- [x] UI navigation generated dynamically from enabled modules
- [ ] Module-specific migrations namespaced by module (not needed yet)
- [x] Module dependencies declared in manifest (if needed)
- [ ] Circular dependencies between modules prevented (not applicable)
- [ ] Module disable gracefully handles existing data (not applicable)

## Audit System Architecture

- [x] Audit events emitted via event emitter pattern
- [x] Audit log writing asynchronous (via audit service)
- [x] Event schema: `tenantId`, `userId`, `action`, `entityType`, `entityId`, `before`, `after`, `requestId`, `timestamp`
- [x] Before/after captured for state changes (create/update/delete)
- [ ] Audit events buffered/batched for performance (not implemented)
- [ ] Worker job for processing audit events (direct write for MVP)
- [x] Audit log retention/archival strategy defined (audit-archival.service.ts)
- [x] Audit queries always filtered by `tenant_id`
- [x] Audit log append-only (no updates/deletes)
- [x] Critical actions defined: role changes, invitations, module toggles

## API Design (tRPC)

- [x] Routers organized by domain (auth, tenant, membership, rbac, modules, audit)
- [x] Input validation via Zod schemas on all procedures
- [x] Procedures use middleware chain: `tenantProcedure`, `permissionProcedure`
- [x] Error codes standardized: UNAUTHORIZED, FORBIDDEN, NOT_FOUND, BAD_REQUEST
- [x] Pagination support for list operations (offset-based)
- [x] Response DTOs exclude sensitive fields (passwords, internal IDs)
- [x] Mutation responses include success indicator and updated entity
- [ ] Batch operations supported where appropriate (not implemented)
- [ ] API versioning strategy defined (future)
- [ ] OpenAPI export path considered (future REST compatibility)

## Worker & Job Architecture

- [x] BullMQ queue per job type (notifications)
- [x] Jobs idempotent (safe to retry)
- [x] Job payload includes `tenantId` for context
- [x] Retry strategy: exponential backoff, max 3 retries
- [x] Dead letter queue for failed jobs (dead-letter.ts)
- [x] Job logging includes `tenantId`, `jobId`, timestamps
- [x] Worker scales independently from API
- [x] Job priority levels defined (queue-config.ts)
- [ ] Job status trackable (not exposed to API)
- [ ] Scheduled jobs use cron expressions (not implemented)

## Subscription & Plan Architecture

- [x] Plan entity defines: modules, limits (max users, max projects)
- [x] Subscription entity links tenant to plan
- [x] Plan enforcement middleware checks limits before mutations
- [ ] Metering/usage tracking for plan limits (basic count only)
- [ ] Upgrade/downgrade flow handles data constraints (not implemented)
- [ ] Trial period supported (not implemented)
- [ ] Plan comparison API for upgrade UI (basic list only)
- [ ] Billing integration abstracted (not implemented)
- [ ] Webhook handling for payment events (not implemented)
- [x] Subscription status affects module access

## Error Handling & Logging

- [x] Structured logging library (Pino)
- [x] All logs include: `requestId`, `tenantId`, `userId`, timestamp, level
- [x] Error serialization strips sensitive data in production
- [x] Uncaught exceptions logged and monitored
- [x] Request ID propagated through entire call chain
- [x] Frontend error boundary catches React errors
- [x] API errors return consistent shape: `{ code, message, details? }`
- [x] Log levels: ERROR (failures), WARN (degraded), INFO (events), DEBUG (dev only)
- [ ] Log aggregation strategy (CloudWatch, Datadog, etc.) - not configured
- [ ] Alert thresholds defined for critical errors - not configured

## Performance & Scalability

- [x] Database connection pooling configured (Prisma pool size)
- [ ] Redis connection pooling configured (not explicit)
- [x] Query optimization: proper indexes, no N+1 queries
- [x] Pagination enforced on large datasets (members, audit logs)
- [ ] Caching strategy for expensive queries (not implemented)
- [x] Worker concurrency limits prevent resource exhaustion (queue-config.ts)
- [x] API response times monitored (metrics middleware)
- [x] Database query timeouts configured (slow query logging)
- [x] Horizontal scaling possible for API and worker
- [x] Stateless design (no in-memory session storage)

## Testing Strategy

- [x] Unit tests for tenant isolation logic
- [x] Unit tests for permission checking logic
- [x] Integration tests for tRPC procedures
- [x] Integration tests for tenant data isolation
- [x] E2E smoke tests for critical flows (Playwright configured)
- [x] Security tests for cross-tenant leakage
- [x] Load testing for concurrent users (k6 configured)
- [ ] Migration rollback tested (not automated)
- [ ] Backup restoration tested (not automated)
- [x] Test data factory/fixtures for each entity

## Deployment & Infrastructure

- [ ] Environment separation: dev, staging, prod (local only)
- [ ] Database migrations run before app deployment (manual)
- [ ] Zero-downtime deployment strategy (not configured)
- [x] Health check endpoint for load balancer (health router)
- [x] Environment variables documented
- [ ] Secrets management via secret manager (not configured)
- [ ] Database backups automated daily (Supabase handles)
- [ ] Monitoring dashboards for API/worker/DB (not configured)
- [ ] Alerting configured for critical failures (not configured)
- [ ] Rollback plan documented (not documented)

## Status

**Overall Progress**: 111/140 items complete (79%)

**Architecture Risk Level**: 🟢 LOW (Solid implementation, production gaps remaining)

### Completed Areas

1. **Constitution Compliance**: 6/6 ✅
2. **Monorepo Structure**: 10/10 ✅
3. **Database Schema**: 9/10 ✅
4. **Tenant Context**: 10/10 ✅
5. **Authentication**: 9/11 ✅
6. **RBAC**: 9/10 ✅
7. **Module System**: 5/10 (MVP scope)
8. **Audit System**: 6/10 (MVP scope)
9. **API Design**: 7/10 ✅
10. **Worker**: 5/10 (MVP scope)
11. **Subscription**: 4/10 (MVP scope)
12. **Error Handling**: 8/10 ✅
13. **Performance**: 7/10 ✅
14. **Testing**: 8/10 ✅
15. **Deployment**: 1/10 (Production prep needed)

### Remaining for Production

- Deployment infrastructure and CI/CD
- Monitoring and alerting
- Redis connection optimization
- Billing integration
- Audit log archival

### Notes

- Core functionality is complete and ready for development use
- Production deployment requires additional infrastructure setup
- Architecture decisions documented in `docs/adr/`
