# Implementation Plan: Platform Core

**Branch**: `001-platform-core` | **Date**: 2025-12-12 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-platform-core/spec.md`

## Summary

Platform Core establishes the foundational multi-tenant infrastructure for Kameleon Suite, including tenant isolation, authentication, RBAC authorization, module enablement, and comprehensive audit logging. This is the control plane that all business modules (Projects, CRM, etc.) will depend on.

**Primary Requirements**:

- Multi-tenant data isolation with subdomain-based tenant resolution
- Pluggable authentication with session management
- Role-based access control (RBAC) with scopes (own/all/team)
- Dynamic module enablement per tenant with subscription plan gating
- Comprehensive audit trail for compliance and troubleshooting

**Technical Approach** (from research):

- Monorepo with separate apps (web, api, worker) and shared packages
- TypeScript/Node.js ecosystem (Next.js 14+, tRPC, Prisma)
- Postgres (Supabase) with tenant_id on all tables
- Redis for BullMQ job queues
- Better Auth for authentication (pluggable)

## Technical Context

**Language/Version**: TypeScript 5.3+, Node.js 20 LTS
**Primary Dependencies**:

- **Frontend**: Next.js 14+ (App Router), React 18+, TailwindCSS, shadcn/ui, tRPC client
- **Backend**: tRPC 10+, Prisma 5+, Zod (validation), Better Auth (AuthN)
- **Worker**: BullMQ, Redis client
- **Database**: Postgres 15+ (via Supabase), Prisma ORM
- **Queue**: Redis 7+ (for BullMQ)
- **Email**: Resend or SendGrid
- **Storage**: Supabase Storage

**Storage**: PostgreSQL 15+ (Supabase managed), Redis 7+ (queue + optional session cache)
**Testing**:

- Unit: Vitest
- Integration: Vitest + Supertest (API testing)
- E2E: Playwright
- Load: k6 or Artillery

**Target Platform**: Web application (modern browsers), Node.js runtime (Docker containers)
**Project Type**: Web (monorepo with multiple apps)

**Performance Goals**:

- API p95 latency < 200ms for standard queries
- Support 100+ concurrent users per tenant without degradation
- Tenant isolation checks add < 5ms overhead
- Audit log writes non-blocking (async via worker)

**Constraints**:

- Zero cross-tenant data leakage (security critical)
- Session/auth state must survive app restarts (database or Redis)
- HTTPS only in staging/production
- All secrets via environment variables (never in code)

**Scale/Scope**:

- Initial: 10-50 tenants, ~500 total users
- Target: 1000+ tenants, 10,000+ users within 12 months
- Audit log: retain 90 days minimum, archive after
- Database size: ~10GB initially, plan for 100GB+

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

### Principle I: Multi-Tenant Isolation by Design

- ✅ All entities include `tenant_id` (UUID, NOT NULL)
- ✅ Tenant-aware DB client (Prisma middleware auto-filters by tenant)
- ✅ Tenant context resolved from subdomain (primary) or header (testing)
- ✅ Fail early on unresolved tenant (400/404 before DB access)
- ✅ Never accept `tenant_id` from client input

### Principle II: Pluggable Authentication / Owned Authorization

- ✅ Better Auth as initial provider (pluggable via adapter pattern)
- ✅ Authorization logic in domain (permission catalog in `packages/platform-types`)
- ✅ Permissions format: `{module}.{resource}.{action}.{scope}`
- ✅ No hardcoded admin checks (admins = roles with broad permissions)

### Principle III: Modules as Independent Units

- ✅ Core packages: `platform-tenancy`, `platform-authz`, `platform-audit`, `platform-types`, `db`
- ✅ Module manifest schema defined
- ✅ Core doesn't depend on business modules
- ✅ Modules declare: permissions, routes, endpoints, jobs, migrations, events

### Principle IV: Internal API First (tRPC)

- ✅ tRPC for all client-server communication
- ✅ Procedures organized by domain (auth, tenant, membership, rbac, modules, audit)
- ✅ Domain logic transport-agnostic (future REST mapping possible)
- ✅ Shared types in `packages/platform-types`

### Principle V: Security by Default

- ✅ Fail-closed: no tenant/permission = access denied
- ✅ Explicit permission checks on all mutations
- ✅ Scopes enforce ownership (own) vs tenant-wide (all)
- ✅ Input validation via Zod on all procedures

### Principle VI: Observability from Day 1

- ✅ Structured logging: all logs include `requestId`, `tenantId`, `userId`
- ✅ Audit events for critical actions (roles, memberships, modules, state changes)
- ✅ Worker job metrics tracked
- ✅ Error tracking configured (Sentry or similar)

**Constitution Compliance**: ✅ ALL GATES PASSED

## Project Structure

### Documentation (this feature)

```text
specs/001-platform-core/
├── plan.md              # This file
├── research.md          # Technology decisions and rationale
├── data-model.md        # Entity definitions and relationships
├── quickstart.md        # Developer setup guide
├── contracts/           # tRPC router contracts
│   ├── auth.ts
│   ├── tenant.ts
│   ├── membership.ts
│   ├── rbac.ts
│   ├── modules.ts
│   └── audit.ts
├── checklists/          # Quality validation checklists
│   ├── requirements.md
│   ├── security.md
│   ├── architecture.md
│   ├── ui-ux.md
│   └── integration.md
└── spec.md              # Feature specification
```

### Source Code (repository root)

```text
# Monorepo Structure (Turborepo or Nx)

apps/
├── web/                 # Next.js 14+ UI (App Router)
│   ├── app/
│   │   ├── (auth)/      # Login, logout, accept invitation
│   │   ├── (dashboard)/ # Main app shell (tenant-aware)
│   │   └── (settings)/  # Platform settings UI
│   ├── components/
│   │   ├── ui/          # shadcn/ui components
│   │   └── features/    # Platform-specific components
│   ├── lib/
│   │   ├── trpc/        # tRPC client setup
│   │   ├── auth/        # Auth helpers
│   │   └── tenancy/     # Tenant context hooks
│   └── middleware.ts    # Auth + tenant middleware
│
├── api/                 # tRPC API server (standalone)
│   ├── src/
│   │   ├── routers/     # tRPC routers by domain
│   │   │   ├── auth.ts
│   │   │   ├── tenant.ts
│   │   │   ├── membership.ts
│   │   │   ├── rbac.ts
│   │   │   ├── modules.ts
│   │   │   └── audit.ts
│   │   ├── middleware/  # Tenant, auth, permission middleware
│   │   ├── services/    # Business logic
│   │   ├── lib/         # Utilities
│   │   └── index.ts     # Server entry
│   └── tests/
│
└── worker/              # BullMQ job processor
    ├── src/
    │   ├── processors/  # Job handlers
    │   │   ├── notifications.ts
    │   │   └── audit.ts
    │   ├── queues/      # Queue definitions
    │   └── index.ts     # Worker entry
    └── tests/

packages/
├── db/                  # Prisma + database
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   ├── src/
│   │   ├── client.ts    # Prisma client export
│   │   └── tenant-middleware.ts  # Auto-filter middleware
│   └── package.json
│
├── platform-types/      # Shared types and constants
│   ├── src/
│   │   ├── permissions.ts  # Permission catalog
│   │   ├── dtos/        # Data transfer objects
│   │   ├── events.ts    # Event schemas
│   │   └── enums.ts     # Status enums, etc.
│   └── package.json
│
├── platform-tenancy/    # Tenant resolution
│   ├── src/
│   │   ├── resolver.ts  # Subdomain/header tenant resolver
│   │   ├── context.ts   # Request-scoped tenant context
│   │   └── middleware.ts # Express/tRPC middleware
│   └── package.json
│
├── platform-authz/      # Authorization helpers
│   ├── src/
│   │   ├── permission-check.ts
│   │   ├── scope-evaluation.ts
│   │   └── middleware.ts  # Permission middleware for tRPC
│   └── package.json
│
└── platform-audit/      # Audit logging
    ├── src/
    │   ├── emitter.ts   # Event emission
    │   ├── writer.ts    # Async audit log writing
    │   └── types.ts     # Audit event schema
    └── package.json

infra/
├── docker/
│   ├── api.Dockerfile
│   ├── worker.Dockerfile
│   └── docker-compose.yml  # Local dev stack
└── scripts/
    └── setup-local.sh   # Local environment setup
```

**Structure Decision**: Web application (Option 2) with monorepo. Three separate applications:

1. `apps/web` - Next.js frontend (tRPC client)
2. `apps/api` - Standalone tRPC server (not Next.js API routes)
3. `apps/worker` - BullMQ job processor

Shared packages provide platform services (tenancy, authz, audit, db). This structure supports independent scaling and deployment of API and worker, while maintaining code reuse.

## Complexity Tracking

> **No constitution violations** - all principles satisfied

This section intentionally left blank. No complexity justifications needed.

---

## Phase 0: Research Summary

_See [research.md](./research.md) for detailed decision rationale_

**Key Technology Decisions**:

1. **Authentication**: Better Auth
   - Rationale: TypeScript-first, Next.js compatible, pluggable
   - Alternative: Auth.js (rejected: less type-safe)

2. **Session Storage**: Database (Prisma)
   - Rationale: Survives restarts, simpler than Redis for MVP
   - Alternative: Redis (future optimization if needed)

3. **tRPC Server**: Standalone Express server
   - Rationale: Independent scaling, clear separation
   - Alternative: Next.js API routes (rejected: couples frontend/backend)

4. **Tenant-Aware DB**: Prisma middleware
   - Rationale: Automatic filtering, single source of truth
   - Alternative: Repository pattern (rejected: more boilerplate)

5. **Audit Processing**: Async via worker
   - Rationale: Non-blocking, reliable with retries
   - Alternative: Sync (rejected: impacts API latency)

---

## Phase 1: Design Artifacts

_See individual files for complete details_

- [data-model.md](./data-model.md) - Entity schemas and relationships
- [contracts/](./contracts/) - tRPC router type definitions
- [quickstart.md](./quickstart.md) - Developer setup guide

---

## Implementation Phases

### Phase A: Repository & Database Foundation

1. Initialize monorepo (Turborepo)
2. Setup `packages/db` with Prisma
3. Create initial schema (Tenant, User, Membership, Role, Permission, RolePermission, TenantModule, Subscription, AuditLog)
4. Seed demo data
5. Setup `packages/platform-types` with permission catalog

### Phase B: Tenant Resolution & Context

1. Implement `packages/platform-tenancy`
2. Subdomain parser + header fallback
3. Request-scoped context
4. Middleware for tRPC
5. Integration tests for tenant isolation

### Phase C: Authentication

1. Setup Better Auth in `apps/api`
2. Session management (database)
3. Login/logout endpoints
4. Frontend auth UI
5. Auth middleware for tRPC

### Phase D: Authorization (RBAC)

1. Implement `packages/platform-authz`
2. Permission check helpers
3. Scope evaluation (own/all)
4. Permission middleware for tRPC
5. RBAC management UI

### Phase E: Membership & Invitations

1. Invitation flow (backend + frontend)
2. Email integration (Resend)
3. Accept invitation UI
4. Member management UI
5. Role assignment UI

### Phase F: Module System

1. Module manifest schema
2. TenantModule CRUD
3. Dynamic navigation generation
4. Module enablement UI
5. Subscription plan enforcement

### Phase G: Audit System

1. Implement `packages/platform-audit`
2. Event emitter
3. Worker processor for audit events
4. Audit log UI
5. Filtering and search

### Phase H: Testing & Hardening

1. Integration test suite
2. E2E smoke tests
3. Security audit (cross-tenant checks)
4. Performance testing
5. Documentation

### Phase I: Deployment

1. Docker containers
2. CI/CD pipeline
3. Staging environment
4. Production environment
5. Monitoring setup

---

## Next Steps

After this plan is approved:

1. Run `/speckit.tasks` to generate detailed task breakdown
2. Begin Phase A (Repository & Database Foundation)
3. Iterate through phases sequentially
4. Use checklists in `checklists/` directory to validate each aspect
5. Document architectural decisions as ADRs in `docs/adr/`

---

**Plan Status**: ✅ Complete
**Ready for**: `/speckit.tasks` command to generate implementation tasks
