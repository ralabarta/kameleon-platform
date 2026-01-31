# tRPC Router Contracts

This document describes all tRPC routers and their procedures.

## Router Overview

| Router       | Path                | Description                         |
| ------------ | ------------------- | ----------------------------------- |
| `tenant`     | `trpc.tenant.*`     | Tenant management operations        |
| `membership` | `trpc.membership.*` | Member management and invitations   |
| `auth`       | `trpc.auth.*`       | Authentication and sessions         |
| `rbac`       | `trpc.rbac.*`       | Role-based access control           |
| `modules`    | `trpc.modules.*`    | Module enablement and subscriptions |
| `audit`      | `trpc.audit.*`      | Audit log queries                   |

---

## Tenant Router

### `tenant.get`

Get current tenant details.

- **Type**: Query
- **Auth**: Required
- **Input**: None
- **Output**: `{ id, slug, name, settings }`

### `tenant.update`

Update tenant settings.

- **Type**: Mutation
- **Auth**: Required
- **Permission**: `platform.tenant.update`
- **Input**: `{ name?, settings? }`
- **Output**: `{ id, slug, name, settings }`

---

## Membership Router

### `membership.list`

List tenant members.

- **Type**: Query
- **Auth**: Required
- **Permission**: `platform.member.view`
- **Input**: `{ page?, limit?, status? }`
- **Output**: `{ members[], total, page }`

### `membership.invite`

Invite a new member.

- **Type**: Mutation
- **Auth**: Required
- **Permission**: `platform.member.invite`
- **Input**: `{ email, roleId }`
- **Output**: `{ membershipId, inviteToken }`

### `membership.updateRole`

Change member's role.

- **Type**: Mutation
- **Auth**: Required
- **Permission**: `platform.member.update`
- **Input**: `{ membershipId, roleId }`
- **Output**: `{ success }`

### `membership.remove`

Remove member from tenant.

- **Type**: Mutation
- **Auth**: Required
- **Permission**: `platform.member.remove`
- **Input**: `{ membershipId }`
- **Output**: `{ success }`

---

## Auth Router

### `auth.login`

Authenticate user.

- **Type**: Mutation
- **Auth**: None
- **Input**: `{ email, password }`
- **Output**: `{ user, accessToken, refreshToken }`

### `auth.logout`

End user session.

- **Type**: Mutation
- **Auth**: Required
- **Input**: None
- **Output**: `{ success }`

### `auth.me`

Get current user.

- **Type**: Query
- **Auth**: Required
- **Input**: None
- **Output**: `{ user, tenant?, membership?, permissions[] }`

### `auth.refresh`

Refresh access token.

- **Type**: Mutation
- **Auth**: Refresh token
- **Input**: None
- **Output**: `{ accessToken }`

---

## RBAC Router

### `rbac.listRoles`

List tenant roles.

- **Type**: Query
- **Auth**: Required
- **Permission**: `platform.role.view`
- **Output**: `{ roles[] }`

### `rbac.createRole`

Create custom role.

- **Type**: Mutation
- **Auth**: Required
- **Permission**: `platform.role.create`
- **Input**: `{ name, description?, permissions[] }`
- **Output**: `{ role }`

### `rbac.updateRole`

Update role.

- **Type**: Mutation
- **Auth**: Required
- **Permission**: `platform.role.update`
- **Input**: `{ roleId, name?, description?, permissions? }`
- **Output**: `{ role }`

### `rbac.deleteRole`

Delete role.

- **Type**: Mutation
- **Auth**: Required
- **Permission**: `platform.role.delete`
- **Input**: `{ roleId }`
- **Output**: `{ success }`

### `rbac.listPermissions`

List available permissions.

- **Type**: Query
- **Auth**: Required
- **Output**: `{ permissions[] }`

---

## Modules Router

### `modules.listAvailable`

List all modules with availability.

- **Type**: Query
- **Auth**: Required
- **Output**: `{ modules[] }`

### `modules.enable`

Enable a module.

- **Type**: Mutation
- **Auth**: Required
- **Permission**: `platform.module.manage`
- **Input**: `{ moduleKey }`
- **Output**: `{ success }`

### `modules.disable`

Disable a module.

- **Type**: Mutation
- **Auth**: Required
- **Permission**: `platform.module.manage`
- **Input**: `{ moduleKey }`
- **Output**: `{ success }`

### `modules.getSubscription`

Get subscription details.

- **Type**: Query
- **Auth**: Required
- **Output**: `{ planKey, limits, usage, allowedModules }`

---

## Audit Router

### `audit.list`

List audit logs.

- **Type**: Query
- **Auth**: Required
- **Permission**: `platform.audit.view`
- **Input**: `{ page?, pageSize?, filters? }`
- **Output**: `{ logs[], total, page, totalPages }`

### `audit.get`

Get single audit entry.

- **Type**: Query
- **Auth**: Required
- **Permission**: `platform.audit.view`
- **Input**: `{ logId }`
- **Output**: `{ log }`

### `audit.getActions`

Get available action types.

- **Type**: Query
- **Auth**: Required
- **Output**: `{ actions }`

---

## Error Codes

| Code                    | Description             |
| ----------------------- | ----------------------- |
| `UNAUTHORIZED`          | Authentication required |
| `FORBIDDEN`             | Permission denied       |
| `NOT_FOUND`             | Resource not found      |
| `BAD_REQUEST`           | Invalid input           |
| `CONFLICT`              | Resource already exists |
| `INTERNAL_SERVER_ERROR` | Server error            |

---

**Last Updated**: 2025-12-12
