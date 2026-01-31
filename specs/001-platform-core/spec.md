# Feature Specification: Platform Core

**Feature Branch**: `001-platform-core`
**Created**: 2025-12-12
**Status**: Draft
**Input**: User description: "Platform Core with multi-tenant isolation, authentication, RBAC, module enablement, and audit logging"

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Tenant Admin Manages Organization (Priority: P1)

As a tenant administrator, I need to create and manage my organization so that my team can securely access and use the platform with proper isolation from other tenants.

**Why this priority**: Core infrastructure for the entire platform. Without tenant management, no other features can function. This is the foundational capability that enables multi-tenancy.

**Independent Test**: Can be fully tested by creating a tenant, accessing it via subdomain, inviting users, and verifying that data is isolated from other tenants. Delivers value by allowing organizations to onboard and operate independently.

**Acceptance Scenarios**:

1. **Given** I am an authorized super-admin, **When** I create a new tenant with a unique slug, **Then** the tenant is created and I can access it via `{slug}.kameleon.app`
2. **Given** I belong to multiple tenants, **When** I log in, **Then** I see a tenant selector and can switch between my authorized tenants
3. **Given** I am logged into Tenant A, **When** I attempt to access data, **Then** I only see data belonging to Tenant A
4. **Given** I am a tenant admin, **When** I invite a user by email, **Then** they receive an invitation and can accept to join the tenant with "invited" status
5. **Given** a user has accepted an invitation, **When** I assign them a role, **Then** their membership becomes "active" with the specified role

---

### User Story 2 - Users Authenticate Securely (Priority: P2)

As a user, I need to log in and log out securely so that I can access my authorized tenants and protect my account.

**Why this priority**: Essential for security and user access. Must come after tenant creation (P1) but before any business functionality can be used.

**Independent Test**: Can be tested by creating a user account, logging in via web interface, verifying session persistence on backend and frontend, and logging out. Delivers immediate security value.

**Acceptance Scenarios**:

1. **Given** I have valid credentials, **When** I submit login form, **Then** I am authenticated and my session is available in backend (`ctx.user`) and frontend
2. **Given** I am logged in, **When** I click logout, **Then** my session is terminated and I am redirected to login page
3. **Given** I have an invitation to a tenant, **When** I accept the invitation, **Then** a membership is created linking me to that tenant
4. **Given** tenant resolution fails (no subdomain/header), **When** any request is made, **Then** system returns early error without accessing database

---

### User Story 3 - Admin Manages Roles and Permissions (Priority: P3)

As a tenant administrator, I need to create custom roles and assign permissions so that I can control what different team members can do within my organization.

**Why this priority**: Enables fine-grained access control. Requires authentication (P2) and tenant management (P1) to be in place first.

**Independent Test**: Can be tested by creating roles, assigning permissions from the central catalog, assigning roles to users, and verifying that permission enforcement blocks unauthorized actions. Delivers access control value.

**Acceptance Scenarios**:

1. **Given** I am a tenant admin, **When** I create a custom role, **Then** the role is created scoped to my tenant
2. **Given** I have a custom role, **When** I assign permissions from the central catalog (platform + projects), **Then** those permissions are associated with the role
3. **Given** a user has a role with specific permissions, **When** they attempt a mutation, **Then** backend checks for explicit permission before allowing the action
4. **Given** a user lacks a required permission, **When** they attempt a restricted action, **Then** backend returns FORBIDDEN error
5. **Given** I assign a role to a membership, **When** I view members list, **Then** I see each member with their assigned role

---

### User Story 4 - Admin Enables Modules and Manages Subscriptions (Priority: P4)

As a tenant administrator, I need to enable/disable modules and manage my subscription plan so that I only pay for features I use and keep my interface uncluttered.

**Why this priority**: Enables modular platform experience and subscription gating. Depends on tenant management (P1) and RBAC (P3) for enforcement.

**Independent Test**: Can be tested by enabling/disabling modules, verifying UI menu changes dynamically, and testing plan limits (e.g., max users). Delivers customization and cost control value.

**Acceptance Scenarios**:

1. **Given** I am a tenant admin, **When** I enable a module (e.g., Projects), **Then** the module appears in my navigation menu and becomes accessible
2. **Given** I have a module enabled, **When** I disable it, **Then** it is removed from navigation and access is blocked
3. **Given** my subscription plan, **When** I check available modules, **Then** I only see modules included in my plan
4. **Given** my plan has limits (e.g., max 10 users), **When** I reach the limit, **Then** backend prevents exceeding the limit with appropriate error
5. **Given** module enablement changes, **When** I refresh the UI, **Then** menu updates to reflect currently enabled modules

---

### User Story 5 - Audit Trail Records Critical Actions (Priority: P5)

As a tenant administrator or compliance officer, I need to view an audit log of critical actions so that I can track changes, investigate issues, and meet compliance requirements.

**Why this priority**: Critical for compliance and troubleshooting but not blocking for basic functionality. Can be implemented after core features (P1-P4) are operational.

**Independent Test**: Can be tested by performing audited actions (role changes, module enablement, member invitations), viewing the audit log UI with filters, and verifying all required fields are captured. Delivers compliance and visibility value.

**Acceptance Scenarios**:

1. **Given** I perform a critical action (change role, invite user, enable module), **When** the action completes, **Then** an audit event is recorded with tenantId, userId, action, entityType, entityId, before/after states, requestId, and timestamp
2. **Given** I create or update a project/ticket in an enabled module, **When** the mutation completes, **Then** the action is recorded in audit log
3. **Given** I am a tenant admin, **When** I access the audit log UI, **Then** I see all audit events for my tenant with filtering by action and date
4. **Given** tickets change state or are reassigned, **When** these events occur, **Then** they are captured in the audit log
5. **Given** any audit event, **When** I view its details, **Then** I see complete before/after state (when applicable) and full context (requestId, timestamp, user)

---

### Edge Cases

- What happens when a user tries to access a tenant they don't belong to via direct URL manipulation?
  - System denies access with FORBIDDEN error after validating tenant context
- What happens when tenant resolution fails (no subdomain, invalid header)?
  - System returns 400/404 error immediately without touching database
- What happens when a user is suspended after logging in?
  - Active sessions remain valid until logout/expiry; new login attempts fail
- What happens when assigning a permission that doesn't exist in the central catalog?
  - System validates against catalog and returns BAD_REQUEST if permission is invalid
- What happens when enabling a module not included in the current subscription plan?
  - System checks plan entitlements and returns FORBIDDEN if module is not allowed
- What happens when a role assigned to users is deleted?
  - System either prevents deletion (if role is in use) or cascades to remove role assignments
- What happens when audit log grows very large?
  - Pagination ensures performance; archival/retention policies apply per constitution

## Requirements _(mandatory)_

### Functional Requirements

**Tenancy**

- **FR-TEN-001**: System MUST resolve tenant from subdomain (`{slug}.kameleon.app`) as primary method
- **FR-TEN-002**: System MUST support tenant override via internal header `X-Tenant-Slug` for testing/internal integrations
- **FR-TEN-003**: System MUST return early error (400/404) when tenant cannot be resolved, without accessing database
- **FR-TEN-004**: System MUST use tenant from context for all operations, never from client input
- **FR-TEN-005**: System MUST provide tenant selector in UI when user belongs to multiple tenants
- **FR-TEN-006**: System MUST enforce complete data isolation between tenants (user in Tenant A cannot see Tenant B data)

**Authentication**

- **FR-AUTH-001**: System MUST provide functional login and logout via web interface
- **FR-AUTH-002**: System MUST make session available in backend (`ctx.user`) after successful login
- **FR-AUTH-003**: System MUST make current user available in frontend after successful login
- **FR-AUTH-004**: System MUST support tenant invitations where admin invites by email, user accepts, and membership is created

**Memberships**

- **FR-MEM-001**: System MUST allow tenant creation by super-admin or via initial setup flow
- **FR-MEM-002**: System MUST allow admins to invite users by email with status tracking (invited/active/suspended)
- **FR-MEM-003**: System MUST allow admins to assign roles to memberships
- **FR-MEM-004**: System MUST allow admins to list all members of their tenant with roles displayed

**RBAC (Authorization)**

- **FR-RBAC-001**: System MUST maintain a central permission catalog covering platform and module permissions
- **FR-RBAC-002**: System MUST allow tenant admins to create, edit, and delete roles scoped to their tenant
- **FR-RBAC-003**: System MUST allow tenant admins to assign permissions from central catalog to tenant roles
- **FR-RBAC-004**: System MUST enforce permissions in backend for all mutations (explicit permission required)
- **FR-RBAC-005**: System MUST enforce permissions in backend for sensitive read operations
- **FR-RBAC-006**: System MUST support `own` scope (owner_user_id == currentUserId) and `all` scope (all resources in tenant)
- **FR-RBAC-007**: System MUST reserve `team` scope for future implementation (no enforcement in MVP)

**Module Enablement & Subscriptions**

- **FR-MOD-001**: System MUST store module enablement per tenant in TenantModules entity
- **FR-MOD-002**: System MUST render navigation menu dynamically based on enabled modules for the tenant
- **FR-SUB-001**: System MUST define subscription plan for each tenant
- **FR-SUB-002**: System MUST gate module access based on plan entitlements
- **FR-SUB-003**: System MUST enforce plan limits (e.g., max users, max projects) with backend validation

**Audit**

- **FR-AUD-001**: System MUST record audit events for role/permission changes
- **FR-AUD-002**: System MUST record audit events for invitation and membership status changes
- **FR-AUD-003**: System MUST record audit events for module enablement/disablement
- **FR-AUD-004**: System MUST record audit events for project/ticket creation and updates (when Projects module is enabled)
- **FR-AUD-005**: System MUST record audit events for ticket state changes and assignments
- **FR-AUD-006**: System MUST provide audit log UI scoped to tenant with filters for action type and date range
- **FR-AUD-007**: All audit events MUST include: tenantId, userId, action, entityType, entityId, before/after states (when applicable), requestId, timestamp

### Key Entities

- **Tenant**: Represents a company/organization. Attributes: id (UUID), slug (unique), name, plan reference, creation timestamp
- **User**: Represents an individual user across all tenants. Attributes: id (UUID), email (unique), name, creation timestamp
- **Membership**: Links User to Tenant with role and status. Attributes: id (UUID), tenant_id, user_id, role_id, status (invited/active/suspended), creation timestamp
- **Role**: Tenant-scoped role with assigned permissions. Attributes: id (UUID), tenant_id, name
- **Permission**: Global permission from central catalog. Attributes: id (UUID), key (e.g., `platform.user.invite`), description, module reference
- **RolePermission**: Junction table linking roles to permissions. Attributes: role_id, permission_id
- **TenantModule**: Tracks enabled modules per tenant. Attributes: tenant_id, module_key (e.g., `projects`), enabled (boolean)
- **Subscription**: Tenant's subscription plan. Attributes: tenant_id, plan_key, status, renewal date (optional)
- **AuditLog**: Records critical actions. Attributes: id (UUID), tenant_id, user_id, action, entityType, entityId, before (JSON), after (JSON), request_id, timestamp

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Tenant administrators can create a new organization and access it via subdomain in under 5 minutes
- **SC-002**: Users can log in, view their tenant(s), and access authorized modules in under 30 seconds
- **SC-003**: System successfully isolates tenant data—100% of API requests correctly filter by tenant context with zero cross-tenant data leaks
- **SC-004**: Tenant administrators can create custom roles, assign permissions, and see enforcement working in under 10 minutes
- **SC-005**: Module enablement changes reflect in UI navigation within 5 seconds without requiring page refresh
- **SC-006**: Audit log captures 100% of critical actions (roles, permissions, memberships, module changes) with complete metadata (tenantId, userId, requestId, before/after)
- **SC-007**: System handles 100 concurrent users across 10 different tenants without performance degradation or context mixing
- **SC-008**: Permission denial (FORBIDDEN) occurs correctly for 100% of attempts to perform unauthorized mutations
- **SC-009**: Subscription plan limits (e.g., max users) are enforced in backend, preventing 100% of attempts to exceed limits
- **SC-010**: Audit log UI allows filtering by action and date, returning results in under 2 seconds for typical tenant data volume (10,000 events)

### Assumptions

- Authentication mechanism (Better Auth, Auth.js, or OIDC) will be selected during implementation; spec is provider-agnostic
- Email delivery for invitations will use a configured email service (implementation detail)
- Initial super-admin account creation happens via manual database seeding or setup script
- Session management (expiry, refresh) follows standard web application best practices (e.g., 24-hour sessions)
- Database supports UUID primary keys and efficient composite indexes on (tenant_id, created_at)
- Before/after state capture in audit log may be limited to metadata for large entities to avoid performance impact
