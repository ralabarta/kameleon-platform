# Data Model: Platform Core

**Feature Branch**: `001-platform-core`
**Created**: 2025-12-12
**Status**: Draft
**Reference**: [spec.md](./spec.md), [plan.md](./plan.md)

## Overview

This document defines all database entities, their attributes, relationships, and constraints for the Platform Core feature. All tables use UUID primary keys and include tenant isolation where applicable.

## Constitutional Compliance

**Principle I: Multi-Tenant Isolation by Design**

- All business entities include `tenant_id UUID NOT NULL`
- Composite indexes on `(tenant_id, id)` for efficient filtering
- Never accept `tenant_id` from client input

**Principle V: Security by Default**

- Foreign keys with appropriate ON DELETE behavior
- NOT NULL constraints where required
- Unique constraints to prevent duplicates

## Entity Definitions

### Tenant

Represents an organization/company in the multi-tenant system.

**Attributes**:

```typescript
{
  id: UUID (PK)
  slug: string (UNIQUE, NOT NULL)
  name: string (NOT NULL)
  created_at: timestamp (NOT NULL, DEFAULT now())
  updated_at: timestamp (NOT NULL, DEFAULT now())
}
```

**Constraints**:

- `slug` must be unique across all tenants (used for subdomain routing)
- `slug` must match pattern: `^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$` (URL-safe)
- `name` max length: 255 characters

**Indexes**:

- Primary: `id`
- Unique: `slug`
- Index: `created_at` (for sorting)

**Relationships**:

- `1 Tenant → N Memberships`
- `1 Tenant → N Roles`
- `1 Tenant → N TenantModules`
- `1 Tenant → 1 Subscription`
- `1 Tenant → N AuditLogs`

**Sample Data**:

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "slug": "acme-corp",
  "name": "Acme Corporation",
  "created_at": "2025-01-15T10:00:00Z",
  "updated_at": "2025-01-15T10:00:00Z"
}
```

---

### User

Represents an individual user who can belong to multiple tenants.

**Attributes**:

```typescript
{
  id: UUID (PK)
  email: string (UNIQUE, NOT NULL)
  name: string (NOT NULL)
  hashed_password: string (NOT NULL)
  created_at: timestamp (NOT NULL, DEFAULT now())
  updated_at: timestamp (NOT NULL, DEFAULT now())
}
```

**Constraints**:

- `email` must be unique globally
- `email` must be valid email format
- `name` max length: 255 characters
- `hashed_password` stored using bcrypt/argon2 (handled by Better Auth)

**Indexes**:

- Primary: `id`
- Unique: `email`
- Index: `created_at`

**Relationships**:

- `1 User → N Memberships` (user can belong to multiple tenants)
- `1 User → N AuditLogs` (user can perform actions in multiple tenants)

**Sample Data**:

```json
{
  "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "email": "john.doe@acme.com",
  "name": "John Doe",
  "hashed_password": "$2b$10$...",
  "created_at": "2025-01-15T10:05:00Z",
  "updated_at": "2025-01-15T10:05:00Z"
}
```

**Notes**:

- User entity is global (not tenant-scoped)
- Tenant association is through Membership entity
- Password hashing delegated to authentication library

---

### Membership

Links a User to a Tenant with a specific Role and status.

**Attributes**:

```typescript
{
  id: UUID (PK)
  tenant_id: UUID (FK → Tenant.id, NOT NULL)
  user_id: UUID (FK → User.id, NOT NULL)
  role_id: UUID (FK → Role.id, NULLABLE)
  status: MembershipStatus (NOT NULL, DEFAULT 'invited')
  created_at: timestamp (NOT NULL, DEFAULT now())
  updated_at: timestamp (NOT NULL, DEFAULT now())
}
```

**Enums**:

```typescript
enum MembershipStatus {
  invited   // User invited but hasn't accepted
  active    // User has accepted and is active
  suspended // User access temporarily revoked
}
```

**Constraints**:

- `(tenant_id, user_id)` must be unique (user can have only one membership per tenant)
- `role_id` can be NULL if user invited but not yet assigned a role
- `status` defaults to 'invited' on creation

**Indexes**:

- Primary: `id`
- Composite: `(tenant_id, id)`
- Composite: `(tenant_id, user_id)` (UNIQUE)
- Index: `user_id` (for user's tenant list)
- Index: `status` (for filtering)

**Foreign Keys**:

- `tenant_id` → `Tenant.id` ON DELETE CASCADE
- `user_id` → `User.id` ON DELETE CASCADE
- `role_id` → `Role.id` ON DELETE SET NULL

**Relationships**:

- `N Memberships → 1 Tenant`
- `N Memberships → 1 User`
- `N Memberships → 1 Role` (optional)

**Sample Data**:

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "tenant_id": "550e8400-e29b-41d4-a716-446655440000",
  "user_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "role_id": "9f8e7d6c-5b4a-3210-fedc-ba9876543210",
  "status": "active",
  "created_at": "2025-01-15T10:10:00Z",
  "updated_at": "2025-01-15T10:15:00Z"
}
```

**Business Rules**:

- User must accept invitation before status changes to 'active'
- Role assignment typically happens after invitation acceptance
- Suspended users retain their role but lose access

---

### Role

Tenant-scoped role that groups permissions.

**Attributes**:

```typescript
{
  id: UUID (PK)
  tenant_id: UUID (FK → Tenant.id, NOT NULL)
  name: string (NOT NULL)
  description: string (NULLABLE)
  is_system: boolean (NOT NULL, DEFAULT false)
  created_at: timestamp (NOT NULL, DEFAULT now())
  updated_at: timestamp (NOT NULL, DEFAULT now())
}
```

**Constraints**:

- `(tenant_id, name)` must be unique (role names unique within tenant)
- `name` max length: 100 characters
- `description` max length: 500 characters
- `is_system` marks built-in roles (Admin, Member) that cannot be deleted

**Indexes**:

- Primary: `id`
- Composite: `(tenant_id, id)`
- Composite: `(tenant_id, name)` (UNIQUE)
- Index: `is_system`

**Foreign Keys**:

- `tenant_id` → `Tenant.id` ON DELETE CASCADE

**Relationships**:

- `N Roles → 1 Tenant`
- `1 Role → N RolePermissions`
- `1 Role → N Memberships`

**Sample Data**:

```json
{
  "id": "9f8e7d6c-5b4a-3210-fedc-ba9876543210",
  "tenant_id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "Project Manager",
  "description": "Can manage all projects and assign tasks",
  "is_system": false,
  "created_at": "2025-01-15T10:20:00Z",
  "updated_at": "2025-01-15T10:20:00Z"
}
```

**System Roles** (seeded):

- **Admin**: Full permissions for tenant management
- **Member**: Basic read permissions

---

### Permission

Global permission catalog (not tenant-scoped).

**Attributes**:

```typescript
{
  id: UUID (PK)
  key: string (UNIQUE, NOT NULL)
  description: string (NOT NULL)
  module: string (NOT NULL)
  scope_support: string[] (NOT NULL, DEFAULT ['all', 'own'])
  created_at: timestamp (NOT NULL, DEFAULT now())
  updated_at: timestamp (NOT NULL, DEFAULT now())
}
```

**Constraints**:

- `key` must be unique globally
- `key` format: `{module}.{resource}.{action}` (e.g., `platform.user.invite`)
- `module` must match registered module key
- `scope_support` array indicates which scopes are valid (all, own, team)

**Indexes**:

- Primary: `id`
- Unique: `key`
- Index: `module` (for filtering by module)

**Relationships**:

- `1 Permission → N RolePermissions`

**Sample Data**:

```json
{
  "id": "1a2b3c4d-5e6f-7890-abcd-ef1234567890",
  "key": "platform.user.invite",
  "description": "Invite new users to the tenant",
  "module": "platform",
  "scope_support": ["all"],
  "created_at": "2025-01-15T09:00:00Z",
  "updated_at": "2025-01-15T09:00:00Z"
}
```

**Platform Permissions** (seeded):

```typescript
const platformPermissions = [
  {
    key: 'platform.user.invite',
    description: 'Invite users',
    module: 'platform',
    scope_support: ['all'],
  },
  {
    key: 'platform.user.manage',
    description: 'Manage user memberships',
    module: 'platform',
    scope_support: ['all'],
  },
  {
    key: 'platform.role.create',
    description: 'Create roles',
    module: 'platform',
    scope_support: ['all'],
  },
  {
    key: 'platform.role.manage',
    description: 'Manage roles and permissions',
    module: 'platform',
    scope_support: ['all'],
  },
  {
    key: 'platform.role.delete',
    description: 'Delete roles',
    module: 'platform',
    scope_support: ['all'],
  },
  {
    key: 'platform.module.manage',
    description: 'Enable/disable modules',
    module: 'platform',
    scope_support: ['all'],
  },
  {
    key: 'platform.audit.view',
    description: 'View audit logs',
    module: 'platform',
    scope_support: ['all'],
  },
  {
    key: 'platform.subscription.view',
    description: 'View subscription details',
    module: 'platform',
    scope_support: ['all'],
  },
];
```

---

### RolePermission

Junction table linking Roles to Permissions with optional scope.

**Attributes**:

```typescript
{
  id: UUID (PK)
  role_id: UUID (FK → Role.id, NOT NULL)
  permission_id: UUID (FK → Permission.id, NOT NULL)
  scope: PermissionScope (NOT NULL, DEFAULT 'all')
  created_at: timestamp (NOT NULL, DEFAULT now())
}
```

**Enums**:

```typescript
enum PermissionScope {
  all  // Access to all resources in tenant
  own  // Access only to resources owned by user
  team // Access to team resources (reserved for future)
}
```

**Constraints**:

- `(role_id, permission_id)` must be unique (can't assign same permission twice)
- `scope` must be in permission's `scope_support` array (validated at application level)

**Indexes**:

- Primary: `id`
- Composite: `(role_id, permission_id)` (UNIQUE)
- Index: `role_id` (for loading role permissions)
- Index: `permission_id` (for permission usage analysis)

**Foreign Keys**:

- `role_id` → `Role.id` ON DELETE CASCADE
- `permission_id` → `Permission.id` ON DELETE CASCADE

**Relationships**:

- `N RolePermissions → 1 Role`
- `N RolePermissions → 1 Permission`

**Sample Data**:

```json
{
  "id": "2b3c4d5e-6f7a-8901-bcde-f12345678901",
  "role_id": "9f8e7d6c-5b4a-3210-fedc-ba9876543210",
  "permission_id": "1a2b3c4d-5e6f-7890-abcd-ef1234567890",
  "scope": "all",
  "created_at": "2025-01-15T10:25:00Z"
}
```

---

### TenantModule

Tracks which modules are enabled for each tenant.

**Attributes**:

```typescript
{
  id: UUID (PK)
  tenant_id: UUID (FK → Tenant.id, NOT NULL)
  module_key: string (NOT NULL)
  enabled: boolean (NOT NULL, DEFAULT true)
  created_at: timestamp (NOT NULL, DEFAULT now())
  updated_at: timestamp (NOT NULL, DEFAULT now())
}
```

**Constraints**:

- `(tenant_id, module_key)` must be unique
- `module_key` must match registered module in application
- Module enablement checked against subscription plan at runtime

**Indexes**:

- Primary: `id`
- Composite: `(tenant_id, module_key)` (UNIQUE)
- Composite: `(tenant_id, enabled)` (for filtering enabled modules)

**Foreign Keys**:

- `tenant_id` → `Tenant.id` ON DELETE CASCADE

**Relationships**:

- `N TenantModules → 1 Tenant`

**Sample Data**:

```json
{
  "id": "3c4d5e6f-7a8b-9012-cdef-123456789012",
  "tenant_id": "550e8400-e29b-41d4-a716-446655440000",
  "module_key": "projects",
  "enabled": true,
  "created_at": "2025-01-15T10:30:00Z",
  "updated_at": "2025-01-15T10:30:00Z"
}
```

**Available Modules** (MVP):

- `platform` (always enabled, core functionality)
- `projects` (optional, project and task management)
- `crm` (future)
- `inventory` (future)

---

### Subscription

Defines the subscription plan and limits for a tenant.

**Attributes**:

```typescript
{
  id: UUID (PK)
  tenant_id: UUID (FK → Tenant.id, NOT NULL, UNIQUE)
  plan_key: string (NOT NULL)
  status: SubscriptionStatus (NOT NULL, DEFAULT 'active')
  max_users: integer (NULLABLE)
  max_projects: integer (NULLABLE)
  allowed_modules: string[] (NOT NULL)
  renewal_date: timestamp (NULLABLE)
  created_at: timestamp (NOT NULL, DEFAULT now())
  updated_at: timestamp (NOT NULL, DEFAULT now())
}
```

**Enums**:

```typescript
enum SubscriptionStatus {
  trial     // Trial period
  active    // Active paid subscription
  past_due  // Payment failed but grace period
  canceled  // Subscription canceled
}
```

**Constraints**:

- `tenant_id` must be unique (one subscription per tenant)
- `plan_key` must match defined plan (starter, professional, enterprise)
- `max_users` NULL means unlimited
- `max_projects` NULL means unlimited
- `allowed_modules` array contains module keys available to this plan

**Indexes**:

- Primary: `id`
- Unique: `tenant_id`
- Index: `plan_key`
- Index: `status`
- Index: `renewal_date` (for billing reminders)

**Foreign Keys**:

- `tenant_id` → `Tenant.id` ON DELETE CASCADE

**Relationships**:

- `1 Subscription → 1 Tenant`

**Sample Data**:

```json
{
  "id": "4d5e6f7a-8b9c-0123-def4-567890123456",
  "tenant_id": "550e8400-e29b-41d4-a716-446655440000",
  "plan_key": "professional",
  "status": "active",
  "max_users": 50,
  "max_projects": 100,
  "allowed_modules": ["platform", "projects"],
  "renewal_date": "2026-01-15T00:00:00Z",
  "created_at": "2025-01-15T10:00:00Z",
  "updated_at": "2025-01-15T10:00:00Z"
}
```

**Plan Definitions** (seeded):

```typescript
const plans = [
  {
    plan_key: 'starter',
    max_users: 5,
    max_projects: 10,
    allowed_modules: ['platform'],
  },
  {
    plan_key: 'professional',
    max_users: 50,
    max_projects: 100,
    allowed_modules: ['platform', 'projects'],
  },
  {
    plan_key: 'enterprise',
    max_users: null, // unlimited
    max_projects: null, // unlimited
    allowed_modules: ['platform', 'projects', 'crm', 'inventory'],
  },
];
```

---

### AuditLog

Records critical actions for compliance and troubleshooting.

**Attributes**:

```typescript
{
  id: UUID (PK)
  tenant_id: UUID (FK → Tenant.id, NOT NULL)
  user_id: UUID (FK → User.id, NULLABLE)
  action: string (NOT NULL)
  entity_type: string (NOT NULL)
  entity_id: UUID (NULLABLE)
  before: JSONB (NULLABLE)
  after: JSONB (NULLABLE)
  request_id: string (NOT NULL)
  ip_address: string (NULLABLE)
  user_agent: string (NULLABLE)
  timestamp: timestamp (NOT NULL, DEFAULT now())
}
```

**Constraints**:

- `action` format: `{entity}.{operation}` (e.g., `role.created`, `membership.updated`)
- `entity_type` must match known entity types (Role, Membership, TenantModule, etc.)
- `before`/`after` capture state changes (NULL for create/delete)
- `user_id` can be NULL for system actions
- `request_id` must be provided for correlation

**Indexes**:

- Primary: `id`
- Composite: `(tenant_id, timestamp DESC)` (for log listing)
- Composite: `(tenant_id, action)` (for filtering by action)
- Composite: `(tenant_id, entity_type, entity_id)` (for entity history)
- Index: `user_id` (for user activity)
- Index: `request_id` (for request tracing)

**Foreign Keys**:

- `tenant_id` → `Tenant.id` ON DELETE CASCADE
- `user_id` → `User.id` ON DELETE SET NULL

**Relationships**:

- `N AuditLogs → 1 Tenant`
- `N AuditLogs → 1 User` (optional)

**Sample Data**:

```json
{
  "id": "5e6f7a8b-9c0d-1234-ef56-789012345678",
  "tenant_id": "550e8400-e29b-41d4-a716-446655440000",
  "user_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "action": "role.updated",
  "entity_type": "Role",
  "entity_id": "9f8e7d6c-5b4a-3210-fedc-ba9876543210",
  "before": {
    "name": "Project Manager",
    "description": "Can manage projects"
  },
  "after": {
    "name": "Project Manager",
    "description": "Can manage all projects and assign tasks"
  },
  "request_id": "req_abc123xyz",
  "ip_address": "192.168.1.100",
  "user_agent": "Mozilla/5.0...",
  "timestamp": "2025-01-15T10:35:00Z"
}
```

**Audited Actions**:

- `role.created`, `role.updated`, `role.deleted`
- `membership.invited`, `membership.activated`, `membership.suspended`
- `module.enabled`, `module.disabled`
- `project.created`, `project.updated`, `project.deleted` (when Projects module enabled)
- `ticket.created`, `ticket.updated`, `ticket.state_changed`, `ticket.assigned`

---

## Entity Relationship Diagram

```mermaid
erDiagram
    TENANT ||--o{ MEMBERSHIP : "has"
    TENANT ||--o{ ROLE : "defines"
    TENANT ||--o{ TENANT_MODULE : "enables"
    TENANT ||--|| SUBSCRIPTION : "subscribes"
    TENANT ||--o{ AUDIT_LOG : "records"

    USER ||--o{ MEMBERSHIP : "belongs"
    USER ||--o{ AUDIT_LOG : "performs"

    MEMBERSHIP }o--|| ROLE : "assigned"

    ROLE ||--o{ ROLE_PERMISSION : "grants"

    PERMISSION ||--o{ ROLE_PERMISSION : "assigned_to"

    TENANT {
        UUID id PK
        string slug UK
        string name
        timestamp created_at
        timestamp updated_at
    }

    USER {
        UUID id PK
        string email UK
        string name
        string hashed_password
        timestamp created_at
        timestamp updated_at
    }

    MEMBERSHIP {
        UUID id PK
        UUID tenant_id FK
        UUID user_id FK
        UUID role_id FK_NULL
        enum status
        timestamp created_at
        timestamp updated_at
    }

    ROLE {
        UUID id PK
        UUID tenant_id FK
        string name
        string description
        boolean is_system
        timestamp created_at
        timestamp updated_at
    }

    PERMISSION {
        UUID id PK
        string key UK
        string description
        string module
        array scope_support
        timestamp created_at
        timestamp updated_at
    }

    ROLE_PERMISSION {
        UUID id PK
        UUID role_id FK
        UUID permission_id FK
        enum scope
        timestamp created_at
    }

    TENANT_MODULE {
        UUID id PK
        UUID tenant_id FK
        string module_key
        boolean enabled
        timestamp created_at
        timestamp updated_at
    }

    SUBSCRIPTION {
        UUID id PK
        UUID tenant_id FK_UK
        string plan_key
        enum status
        integer max_users
        integer max_projects
        array allowed_modules
        timestamp renewal_date
        timestamp created_at
        timestamp updated_at
    }

    AUDIT_LOG {
        UUID id PK
        UUID tenant_id FK
        UUID user_id FK_NULL
        string action
        string entity_type
        UUID entity_id
        jsonb before
        jsonb after
        string request_id
        string ip_address
        string user_agent
        timestamp timestamp
    }
```

## Tenant Isolation Strategy

### Data Filtering

All queries on tenant-scoped tables MUST include `tenant_id` in WHERE clause:

```sql
-- ✅ CORRECT
SELECT * FROM memberships WHERE tenant_id = $1 AND status = 'active';

-- ❌ WRONG (missing tenant filter)
SELECT * FROM memberships WHERE status = 'active';
```

### Prisma Middleware Implementation

```typescript
// packages/db/src/tenant-middleware.ts
prisma.$use(async (params, next) => {
  const tenantScopedModels = [
    'Membership',
    'Role',
    'RolePermission',
    'TenantModule',
    'Subscription',
    'AuditLog',
  ];

  if (tenantScopedModels.includes(params.model)) {
    const tenantId = getTenantContext(); // from request context

    if (!tenantId) {
      throw new Error('Tenant context required');
    }

    // Auto-inject tenant_id on create
    if (params.action === 'create') {
      params.args.data.tenant_id = tenantId;
    }

    // Auto-filter by tenant_id on queries
    if (['findMany', 'findFirst', 'findUnique', 'update', 'delete'].includes(params.action)) {
      params.args.where = {
        ...params.args.where,
        tenant_id: tenantId,
      };
    }
  }

  return next(params);
});
```

## Performance Considerations

### Composite Indexes

All tenant-scoped tables have composite indexes for efficient queries:

```sql
CREATE INDEX idx_memberships_tenant_id ON memberships(tenant_id, id);
CREATE INDEX idx_memberships_tenant_created ON memberships(tenant_id, created_at DESC);
CREATE INDEX idx_audit_logs_tenant_timestamp ON audit_logs(tenant_id, timestamp DESC);
CREATE INDEX idx_audit_logs_tenant_action ON audit_logs(tenant_id, action);
```

### Query Patterns

**List members of tenant**:

```sql
-- Uses idx_memberships_tenant_id
SELECT * FROM memberships WHERE tenant_id = $1 ORDER BY created_at DESC;
```

**Get tenant's roles**:

```sql
-- Uses idx_roles_tenant_id
SELECT * FROM roles WHERE tenant_id = $1 AND is_system = false;
```

**Audit log with filters**:

```sql
-- Uses idx_audit_logs_tenant_action
SELECT * FROM audit_logs
WHERE tenant_id = $1
  AND action LIKE 'role.%'
  AND timestamp > $2
ORDER BY timestamp DESC
LIMIT 50;
```

### Connection Pooling

```typescript
// packages/db/src/client.ts
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
  log: ['query', 'error', 'warn'],
  pool: {
    min: 2,
    max: 20,
    acquireTimeoutMillis: 10000,
    idleTimeoutMillis: 30000,
  },
});
```

## Migration Strategy

### Initial Migration

```bash
# Create initial schema
npx prisma migrate dev --name init

# Apply to production
npx prisma migrate deploy
```

### Migration Best Practices

1. **One logical change per migration** (add table, add column, etc.)
2. **Test migrations on copy of production data**
3. **Always write DOWN migration** for rollback
4. **Never modify existing migrations** after deployment
5. **Use transactions** for multi-step migrations

### Example Migration

```sql
-- Migration: add_tenant_settings
-- Up
CREATE TABLE tenant_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  timezone VARCHAR(50) NOT NULL DEFAULT 'UTC',
  language VARCHAR(10) NOT NULL DEFAULT 'en',
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now(),
  UNIQUE(tenant_id)
);

CREATE INDEX idx_tenant_settings_tenant ON tenant_settings(tenant_id);

-- Down
DROP TABLE tenant_settings;
```

## Seed Data

### Demo Tenant Setup

```typescript
// packages/db/prisma/seed.ts
const demoTenant = await prisma.tenant.create({
  data: {
    slug: 'demo',
    name: 'Demo Organization',
  },
});

const adminUser = await prisma.user.create({
  data: {
    email: 'admin@demo.com',
    name: 'Admin User',
    hashed_password: await hash('demo123'),
  },
});

const adminRole = await prisma.role.create({
  data: {
    tenant_id: demoTenant.id,
    name: 'Admin',
    description: 'Full administrative access',
    is_system: true,
  },
});

// Assign all permissions to Admin role
const allPermissions = await prisma.permission.findMany();
await prisma.rolePermission.createMany({
  data: allPermissions.map((p) => ({
    role_id: adminRole.id,
    permission_id: p.id,
    scope: 'all',
  })),
});

await prisma.membership.create({
  data: {
    tenant_id: demoTenant.id,
    user_id: adminUser.id,
    role_id: adminRole.id,
    status: 'active',
  },
});

await prisma.subscription.create({
  data: {
    tenant_id: demoTenant.id,
    plan_key: 'professional',
    status: 'active',
    max_users: 50,
    max_projects: 100,
    allowed_modules: ['platform', 'projects'],
  },
});
```

## Validation Rules

### Application-Level Validation

**Tenant**:

- Slug: `/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/`
- Name: 1-255 characters

**User**:

- Email: Valid email format (RFC 5322)
- Name: 1-255 characters
- Password: Min 8 characters, at least one uppercase, one lowercase, one number

**Membership**:

- Cannot invite user already member of tenant
- Cannot assign role from different tenant

**Role**:

- Name: 1-100 characters, unique within tenant
- Cannot delete system roles
- Cannot delete role assigned to members (or cascade)

**RolePermission**:

- Scope must be in permission's scope_support array
- Cannot assign permission from non-enabled module

**TenantModule**:

- Module must exist in application
- Module must be in subscription's allowed_modules

**Subscription**:

- Cannot enable modules not in allowed_modules
- Cannot exceed max_users or max_projects limits

## Status

**Document Status**: ✅ Complete
**Review Status**: Pending
**Implementation Status**: Ready for Phase 1 (Foundational Infrastructure)

---

**Next Steps**:

1. Review entity definitions with team
2. Validate indexes cover query patterns
3. Begin Prisma schema implementation (Task T018-T030)
4. Create seed data for local development
5. Implement tenant middleware (Task T031-T034)

---

**Last Updated**: 2025-12-12
**Maintained By**: Platform Core Team
**Related Documents**: [spec.md](./spec.md), [plan.md](./plan.md), [tasks.md](./tasks.md)
