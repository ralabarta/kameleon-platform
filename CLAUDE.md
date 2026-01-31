# Kameleon Platform - Implementation Notes

This document contains implementation notes and guidelines for working with the Kameleon Platform codebase.

## Architecture Overview

Kameleon is a multi-tenant SaaS platform built with:

- **Next.js 14** - Frontend with App Router
- **tRPC** - Type-safe API layer
- **Prisma** - Database ORM with PostgreSQL
- **BullMQ** - Background job processing with Redis
- **next-intl** - Internationalization (i18n)
- **next-themes** - Theme management

### User Hierarchy

```
SuperAdmin (Platform Level)
└── Manages all Tenants, Subscription Plans, Platform Settings

Tenant Admin (Organization Level)
└── Manages Tenant Settings, User Groups, Roles, Members

User (Individual Level)
└── Manages personal Preferences (theme, locale, notifications)
```

## SuperAdmin System

### Access

- Email: `superadmin@kameleon.local`
- Password: `SuperAdmin123!`
- Route: `/superadmin`

### Capabilities

- **Dashboard**: Platform-wide statistics
- **Tenant Management**: Create, edit, delete tenants
- **Subscription Plans**: Manage pricing, limits, modules
- **Platform Settings**: Global configuration (SEO, locales)

### Protected Routes

```typescript
// All SuperAdmin routes use superAdminProcedure
export const superAdminProcedure = t.procedure.use(authMiddleware).use(async ({ ctx, next }) => {
  const isSuperAdmin = await prisma.superAdmin.findUnique({
    where: { userId: ctx.user.id },
  });
  if (!isSuperAdmin) throw new TRPCError({ code: 'FORBIDDEN' });
  return next();
});
```

## User Groups

User Groups allow organizing users and assigning roles collectively:

```typescript
// Group with members and role assignments
const group = await prisma.userGroup.findUnique({
  where: { id: groupId },
  include: {
    members: { include: { membership: { include: { user: true } } } },
    roleAssignments: { include: { role: true } },
  },
});
```

### Permission Inheritance

Users inherit permissions from:

1. Direct role assignments (RoleAssignment)
2. Group role assignments (GroupRoleAssignment → UserGroupMembership)

## Internationalization (i18n)

### Supported Locales

- `en` - English (default)
- `es` - Spanish

### Translation Files

```
apps/web/locales/
├── en/
│   ├── common.json
│   ├── settings.json
│   ├── superadmin.json
│   └── errors.json
└── es/
    └── ... (same structure)
```

### Usage

```typescript
import { useTranslations } from 'next-intl';

function MyComponent() {
  const t = useTranslations('settings');
  return <h1>{t('general.title')}</h1>;
}
```

## Theme System

### Available Themes

- `light` - Light mode
- `dark` - Dark mode
- `system` - Follow OS preference

### Usage

```typescript
import { useTheme } from 'next-themes';

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  return <button onClick={() => setTheme('dark')}>Dark</button>;
}
```

## Security

### Password Hashing

**CRITICAL**: Always use bcrypt for password hashing (NEVER SHA256 or MD5).

```typescript
// ✅ Correct - bcrypt with cost factor 10
import bcrypt from 'bcrypt';
const hashedPassword = await bcrypt.hash(password, 10);

// ✅ Correct - Verify password
const isValid = await bcrypt.compare(password, hashedPassword);
```

### Tenant Isolation

**CRITICAL**: All data operations must be tenant-scoped.

```typescript
// ✅ Correct - Always include tenantId
await prisma.role.findMany({
  where: { tenantId: ctx.tenant.tenantId },
});

// ❌ Wrong - Never query without tenant filter
await prisma.role.findMany();
```

### SuperAdmin Protection

SuperAdmin routes are protected at multiple levels:

1. **API**: `superAdminProcedure` middleware
2. **Frontend**: SuperAdmin verification in layout
3. **Navigation**: Links only visible to SuperAdmins

## Key Routes

| Route                  | Purpose                        |
| ---------------------- | ------------------------------ |
| `/dashboard`           | Tenant dashboard               |
| `/members`             | Member management              |
| `/settings/general`    | Tenant general settings        |
| `/settings/branding`   | Tenant branding (logo, colors) |
| `/settings/groups`     | User groups management         |
| `/settings/roles`      | Role management                |
| `/profile/preferences` | User preferences               |
| `/superadmin`          | SuperAdmin dashboard           |
| `/superadmin/tenants`  | Tenant management              |
| `/superadmin/plans`    | Subscription plans             |
| `/superadmin/settings` | Platform settings              |

## Key Files

| Purpose                | Location                                     |
| ---------------------- | -------------------------------------------- |
| tRPC Router            | `apps/api/src/router.ts`                     |
| Auth Context           | `apps/api/src/trpc.ts`                       |
| Database Schema        | `packages/db/prisma/schema.prisma`           |
| Permissions            | `packages/platform-types/src/permissions.ts` |
| SuperAdmin Router      | `apps/api/src/routers/superadmin.ts`         |
| Tenant Settings Router | `apps/api/src/routers/tenant-settings.ts`    |
| User Groups Router     | `apps/api/src/routers/user-groups.ts`        |
| i18n Config            | `apps/web/src/i18n.ts`                       |
| Theme Provider         | `apps/web/src/providers/theme-provider.tsx`  |

## Phase Status

### Original Phases

- [x] Phase 1-7: Core Platform (Tenant, Auth, RBAC, Modules, Audit)

### SuperAdmin & Multi-Tenancy Architecture

- [x] Sprint 1: Backend Foundation (SuperAdmin service, tRPC procedures)
- [x] Sprint 2: Data Migration & Seeding
- [x] Sprint 3: i18n & Themes
- [x] Sprint 4: Frontend SuperAdmin (Dashboard, Tenants, Plans, Settings)
- [x] Sprint 5: Frontend Tenant Admin (General, Branding, Groups)
- [x] Sprint 6: Frontend User Preferences
- [x] Sprint 7: Documentation

### Security Audit

- [x] Phase 1A: Password Hashing Security (bcrypt)
- [x] Phase 1B: Tenant Context Isolation (AsyncLocalStorage)
- [x] Phase 1C: Tenant Creation Protection (API Key)

---

**Last Updated**: 2025-12-15
