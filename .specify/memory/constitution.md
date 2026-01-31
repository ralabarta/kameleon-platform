<!--
  ============================================================================
  SYNC IMPACT REPORT
  ============================================================================
  Version Change: [INITIAL] → 1.0.0
  Change Type: MAJOR (Initial ratification of constitution)

  Modified Principles:
  - NEW: I. Multi-Tenant Isolation by Design
  - NEW: II. Pluggable Authentication / Owned Authorization
  - NEW: III. Modules as Independent Units
  - NEW: IV. Internal API First (tRPC)
  - NEW: V. Security by Default
  - NEW: VI. Observability from Day 1

  Added Sections:
  - Product Vision
  - Scope & Non-Scope (MVP)
  - High-Level Architecture
  - Tenancy Model
  - Authorization (RBAC) & Permissions
  - Audit System
  - Events & Jobs
  - Repository Conventions
  - Quality: Testing, Migrations, Review
  - Deployment & Environments
  - Change Process (ADRs)
  - Appendix A: New Module Checklist

  Removed Sections:
  - None (initial version)

  Templates Requiring Updates:
  ✅ .specify/templates/plan-template.md - Constitution Check section already generic
  ✅ .specify/templates/spec-template.md - No constitution-specific constraints needed
  ✅ .specify/templates/tasks-template.md - Task categories align with testing principles

  Follow-up TODOs:
  - None - all placeholders resolved
  ============================================================================
-->

# Kameleon Suite Constitution

> This document is the project's constitution.
> If a decision contradicts this document, **update here first** (via ADR) or
> consider it an architectural bug.

## Product Vision

Kameleon Suite is a **modular enterprise suite** (Odoo-style) for operating
organizations: CRM, Projects, ERP, HR, Documents, Notifications, Reports, and AI.

**Core characteristics** (always present):

- **Multi-tenant**: Separate companies/organizations
- **Roles & permissions**: RBAC with scopes
- **Subscriptions & enableable modules**: Feature gating per tenant
- **Audit**: Action traceability
- **Extensible architecture**: Add modules and reuse in new applications

## Core Principles

### I. Multi-Tenant Isolation by Design

**RULE**: Every business entity MUST include `tenant_id`. No read/write
operation occurs without a resolved tenant. Tenant context exists at the
request level and is mandatory.

**RATIONALE**: Data isolation is a security and correctness requirement, not an
afterthought. Failing to enforce tenant context at the database layer risks
catastrophic data leaks.

**ENFORCEMENT**:

- Use tenant-aware database client (auto-filter, auto-insert)
- Reject requests without resolvable tenant (fail early)
- Never accept `tenant_id` from client input as source of truth

### II. Pluggable Authentication / Owned Authorization

**RULE**: Authentication (AuthN) strategy can change (provider, mechanism).
Authorization (AuthZ), permissions, and policies are owned by the domain and
remain stable.

**RATIONALE**: AuthN providers evolve (OAuth2, SAML, custom), but business
logic for "who can do what" is domain-specific and must not couple to the
authentication layer.

**ENFORCEMENT**:

- AuthN: Session/claims (pluggable adapters)
- AuthZ: `requirePermission(permission)` + scopes (own/all/team)
- No hardcoded admin checks; model admins as roles with broad permissions

### III. Modules as Independent Units

**RULE**: Each module declares permissions, UI routes, tRPC endpoints, worker
jobs, migrations/entities, and events. The core does NOT depend on modules;
modules depend on the core.

**RATIONALE**: Modules must be independently enableable, testable, and
deployable. Coupling core to modules creates circular dependencies and
prevents modular growth.

**ENFORCEMENT**:

- Module manifest declares: `moduleKey`, permissions, routes, endpoints, jobs
- Core provides platform services (tenancy, authz, audit)
- Modules register themselves; core loads enabled modules per tenant

### IV. Internal API First (tRPC)

**RULE**: No public API in early phases. tRPC prioritizes developer experience
and velocity. Architecture MUST allow future REST/OpenAPI exposure without
massive rewrites (but not MVP priority).

**RATIONALE**: Internal API optimizes for iteration speed. Public APIs require
versioning, documentation, and backward compatibility that slow MVP delivery.

**ENFORCEMENT**:

- tRPC procedures for all client-server communication
- Design domain logic to be transport-agnostic (future REST mapping)
- API contracts live in shared types package

### V. Security by Default

**RULE**: "Fail closed"—without tenant or permission, access is denied. Apply
the principle of least privilege: permissions are explicit; no implicit "allow
all".

**RATIONALE**: Security bugs from default-allow are catastrophic in multi-tenant
systems. Explicit deny-by-default forces conscious permission grants.

**ENFORCEMENT**:

- All tRPC procedures require tenant context
- Mutations require explicit permission declaration
- Sensitive reads require permission checks
- No wildcard permissions without justification

### VI. Observability from Day 1

**RULE**: All logs MUST include `requestId`, `tenantId`, and (when applicable)
`userId`. Audit trail registers critical actions and relevant changes.

**RATIONALE**: Without structured logging and audit, debugging multi-tenant
issues is impossible. Observability is not optional—it's architectural.

**ENFORCEMENT**:

- Structured logging with required context fields
- Audit events for: role/permission changes, module enablement, workflow state
  transitions, assignments
- Log aggregation and querying capability in staging/production

## Scope & Non-Scope (MVP)

### Included (MVP)

**Platform (Control Plane)**:

- Multi-tenant (Tenant/Company)
- Authentication (pluggable, NOT Supabase Auth)
- Memberships (User ↔ Tenant)
- RBAC per tenant (roles, permissions, scopes)
- Module enablement per tenant (TenantModules)
- Subscriptions/plans (minimal: module gating + basic limits)
- Audit (AuditLog) for critical actions
- Demo seeds (tenant + admin + base roles)

**Business Module (Data Plane)**:

- **Projects**: Projects, Tickets/Tasks with state, Kanban, assignments,
  comments, attachments

**Worker**:

- BullMQ + Redis
- At least 1 real job (notification on ticket assignment or daily digest)

**Storage**:

- Supabase Storage for attachments
- Metadata in Postgres

**Delivery**:

- Reproducible local dev
- Staging and production deployed
- Minimal CI/CD + smoke tests

### Not Included (MVP)

- Public API for third parties
- Public marketplace for extensions
- Full enterprise-grade ERP (complex accounting/inventory)
- Complete HR module
- Multi-region / data residency

## High-Level Architecture

**Monorepo** with three applications:

- `apps/web`: Next.js UI (App Router)
- `apps/api`: Internal tRPC API server
- `apps/worker`: BullMQ job processors

**Database**: Postgres (Supabase) + Prisma in `packages/db`

**Storage**: Supabase Storage (files) + metadata in Postgres

**Queue**: Redis for BullMQ

**Layers**:

- **Platform Core (Control Plane)**: tenants, auth, RBAC, subscriptions, module
  enablement, audit
- **Business Modules (Data Plane)**: Projects, CRM, ERP, HR, Docs,
  Notifications, Reporting, AI

## Tenancy Model

### Definitions

- **Tenant**: Company/organization that owns data
- **Membership**: User ↔ Tenant relationship with role(s) and status
  (active/invited/suspended)

### Tenant Resolution

**Order** (recommended):

1. Subdomain: `{tenant}.kameleon.app`
2. Internal header: `X-Tenant-Slug` / `X-Tenant-Id` (testing/internal
   integrations only)

**Rule**: If tenant cannot be resolved → return **400/404** (convention), never
touch database.

### Database Rule

- Every business table has `tenant_id` (UUID)
- Typical composite indexes: `(tenant_id, id)`, `(tenant_id, created_at)`, and
  entity-specific indexes

## Authorization (RBAC) & Permissions

### Permission Format

`{module}.{resource}.{action}.{scope?}`

**Examples**:

- `projects.ticket.read.own`
- `projects.ticket.write.all`
- `crm.lead.convert`
- `platform.user.invite`

### Standard Scopes

- `own`: Resources where `owner_user_id == currentUserId`
- `all`: All resources in the tenant
- `team`: Reserved for future phase (team/department)

### Rules

- Every endpoint or action **always** declares the required permission
- "Admin" is modeled as a role with broad permissions (no hardcoded superusers)

## Audit System

**Register for critical actions**:

- Creation/deletion/update of key entities
- State changes (workflows)
- Assignments (owner/assignee)
- Role/permission/subscription changes
- Access to sensitive documents (if applicable)

**Minimum format**:

- `tenantId`, `userId`, `action`, `entityType`, `entityId`, `before`, `after`,
  `requestId`, `timestamp`

## Events & Jobs

- Business operations emit **domain events** (internal)
- Worker processes:
  - Notifications (in-app/email)
  - Scheduled tasks
  - Report or PDF generation (future)
- Events feed audit and reporting systems

## Repository Conventions

**Expected structure**:

- `apps/` – Deployable applications
- `packages/` – Reusable libraries (the "platform")
- `docs/` – Decisions (ADRs) and architecture documentation
- `infra/` – Local tooling and scripts

**Rule**: Reusable core lives in `packages/platform-*`. A new module MUST avoid
duplicating tenancy/authz/audit logic.

## Quality: Testing, Migrations, Review

### Minimum Tests per Feature

- Unit tests for permission/tenancy logic
- Integration tests for critical endpoints
- Smoke test (login + list resource) for deployment

### Migrations

- Every new entity ⇒ migration + seed (when applicable)
- No manual database changes without migration

### Reviews

- PR without permissions/audit where required ⇒ not merged
- PR touching multi-tenant ⇒ requires "data isolation" review

## Deployment & Environments

**Environments**: `dev` (local), `staging`, `prod`

**DB/Storage**: Supabase (staging and prod)

**Scaling**: `apps/api` and `apps/worker` scale independently

**Migrations**: Run before starting `api` in each deployment

## Change Process (ADRs)

Any significant change requires an ADR (Architecture Decision Record):

- Multi-tenant strategy
- Permission model
- Base framework choices
- Module contract changes
- Auth schema changes

**Location**: `docs/adr/NNNN-title.md`

## Appendix A: New Module Checklist

When adding a new module:

1. Define `moduleKey` and purpose
2. Define permission catalog
3. Define entities (all with `tenant_id`)
4. Define routers (tRPC) and access policies
5. Define UI routes and navigation (only if module is enabled)
6. Emit events + audit for critical actions
7. Add jobs if applicable
8. Minimum tests + seeds
9. Update docs (manifest + permissions)

## Governance

**Supremacy**: This constitution supersedes all other practices.

**Amendments**: Require ADR, approval, and migration plan for impacted code.

**Compliance**: All PRs and reviews MUST verify compliance with these
principles. Complexity MUST be justified against simpler alternatives.
Violations without justification are rejected.

**Runtime Guidance**: For agent-specific development guidance, reference
`docs/Agents-BE.md` (backend) and `docs/Agents-FE.md` (frontend).

**Version**: 1.0.0 | **Ratified**: 2025-12-12 | **Last Amended**: 2025-12-12
