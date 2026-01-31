# Arquitectura SuperAdmin & Multi-Tenancy Mejorada

**Fecha**: 2025-12-14
**Versión**: 2.0
**Estado**: 📋 Planificación

---

## 🎯 Objetivo

Implementar una arquitectura de permisos de 3 niveles:

1. **SuperAdmin** - Gestión global de la plataforma
2. **Tenant Admin** - Gestión del tenant específico
3. **Members** - Usuarios con permisos según roles y grupos

---

## 📐 Arquitectura de Permisos

### Nivel 1: SuperAdmin (Global)

**Alcance**: Toda la plataforma
**Único**: Sí (uno o pocos superadmins)

**Privilegios**:

- ✅ Crear tenants
- ✅ Editar/eliminar tenants
- ✅ Gestionar planes de suscripción (CRUD)
- ✅ Editar características de planes (módulos permitidos, límites)
- ✅ Gestionar configuración global de plataforma
  - Nombre de la plataforma
  - Favicon global
  - SEO y metadatos
  - Descripciones
- ✅ Ver/auditar todos los tenants
- ✅ Gestionar roles y permisos globales
- ✅ Acceder a cualquier tenant (modo debug)

**NO puede**:

- ❌ Editar datos específicos de un tenant (logo del tenant, etc.)
- ❌ Actuar como usuario dentro de un tenant (debe usar impersonation)

### Nivel 2: Tenant Admin (Por Tenant)

**Alcance**: Tenant específico
**Cantidad**: Uno o varios por tenant

**Privilegios**:

- ✅ Editar configuración del tenant
  - Logo del tenant
  - Favicon del tenant
  - Nombre del tenant
  - Slug del tenant
  - Descripción
  - Colores de marca
- ✅ Invitar miembros al tenant
- ✅ Crear roles personalizados del tenant
- ✅ Asignar permisos a roles
- ✅ Crear grupos de usuarios
- ✅ Asignar usuarios a grupos
- ✅ Asignar roles a grupos
- ✅ Ver audit logs del tenant
- ✅ Gestionar suscripción (upgrade/downgrade)

**NO puede**:

- ❌ Cambiar de plan sin aprobación (si requiere pago)
- ❌ Editar configuración global de la plataforma
- ❌ Ver otros tenants

### Nivel 3: Members (Por Tenant)

**Alcance**: Tenant específico
**Cantidad**: Múltiples

**Privilegios**:

- ✅ Editar su propio perfil
  - Nombre
  - Email
  - Password
  - Avatar
  - Preferencias (theme, locale)
- ✅ Realizar operaciones según permisos asignados
- ✅ Cambiar configuración personal (theme, idioma)

**NO puede**:

- ❌ Ver/editar datos de otros usuarios (sin permiso)
- ❌ Cambiar configuración del tenant
- ❌ Invitar usuarios (sin permiso)

---

## 🗄️ Esquema de Base de Datos

### Nuevas Tablas

#### 1. **SuperAdmin**

```prisma
model SuperAdmin {
  id        String   @id @default(uuid())
  userId    String   @unique
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@map("super_admins")
}
```

**Propósito**: Identificar qué usuarios son SuperAdmins globales

#### 2. **PlatformSettings**

```prisma
model PlatformSettings {
  id          String   @id @default(uuid())
  key         String   @unique  // "platform_name", "favicon_url", "seo_title", etc.
  value       String   @db.Text // JSON or plain text
  description String?  // Human-readable description
  type        String   // "text", "json", "url", "boolean"
  category    String   // "general", "seo", "branding"
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@map("platform_settings")
}
```

**Settings predefinidos**:

- `platform_name`: "Kameleon Platform"
- `platform_description`: "Multi-tenant SaaS platform"
- `favicon_url`: "/favicon.ico"
- `seo_title`: "Kameleon - Enterprise SaaS"
- `seo_description`: "..."
- `default_locale`: "en"
- `supported_locales`: ["en", "es"]

#### 3. **SubscriptionPlan**

```prisma
model SubscriptionPlan {
  id              String         @id @default(uuid())
  key             String         @unique  // "starter", "professional", "enterprise"
  name            String         // "Starter Plan"
  description     String?        @db.Text
  priceMonthly    Decimal?       @db.Decimal(10, 2)
  priceYearly     Decimal?       @db.Decimal(10, 2)
  maxUsers        Int
  maxProjects     Int
  allowedModules  String[]       // Array of module keys
  features        Json?          // Additional features as JSON
  isActive        Boolean        @default(true)
  sortOrder       Int            @default(0)
  createdAt       DateTime       @default(now())
  updatedAt       DateTime       @updatedAt

  subscriptions   Subscription[]

  @@map("subscription_plans")
}
```

**Migración de datos existentes**:

- Mover planes hardcoded a tabla
- Seeds con planes actuales

#### 4. **TenantSettings**

```prisma
model TenantSettings {
  id              String   @id @default(uuid())
  tenantId        String   @unique
  tenant          Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  // Branding
  logoUrl         String?
  faviconUrl      String?
  primaryColor    String?  @default("#3b82f6")  // Tailwind blue-500
  secondaryColor  String?  @default("#8b5cf6")  // Tailwind purple-500

  // Metadata
  description     String?  @db.Text
  timezone        String   @default("UTC")
  dateFormat      String   @default("YYYY-MM-DD")
  timeFormat      String   @default("HH:mm")

  // Features
  allowSelfSignup Boolean  @default(false)
  requireEmailVerification Boolean @default(true)

  // Custom fields (JSON)
  customFields    Json?

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@map("tenant_settings")
}
```

#### 5. **UserGroup**

```prisma
model UserGroup {
  id          String   @id @default(uuid())
  tenantId    String
  tenant      Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  name        String   // "Developers", "Managers", "Sales Team"
  description String?  @db.Text
  color       String?  // For UI badge

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  members     UserGroupMembership[]
  roleAssignments GroupRoleAssignment[]

  @@unique([tenantId, name])
  @@map("user_groups")
}
```

#### 6. **UserGroupMembership**

```prisma
model UserGroupMembership {
  id        String    @id @default(uuid())
  groupId   String
  group     UserGroup @relation(fields: [groupId], references: [id], onDelete: Cascade)
  userId    String
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  createdAt DateTime  @default(now())

  @@unique([groupId, userId])
  @@map("user_group_memberships")
}
```

#### 7. **GroupRoleAssignment**

```prisma
model GroupRoleAssignment {
  id        String    @id @default(uuid())
  groupId   String
  group     UserGroup @relation(fields: [groupId], references: [id], onDelete: Cascade)
  roleId    String
  role      Role      @relation(fields: [roleId], references: [id], onDelete: Cascade)

  createdAt DateTime  @default(now())

  @@unique([groupId, roleId])
  @@map("group_role_assignments")
}
```

#### 8. **UserPreferences**

```prisma
model UserPreferences {
  id        String   @id @default(uuid())
  userId    String   @unique
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  // UI Preferences
  theme     String   @default("light")  // "light", "dark", "system"
  locale    String   @default("en")     // "en", "es"

  // Notifications
  emailNotifications Boolean @default(true)
  pushNotifications  Boolean @default(true)

  // Display
  compactMode   Boolean @default(false)
  sidebarOpen   Boolean @default(true)

  // Custom preferences (JSON)
  customPrefs   Json?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@map("user_preferences")
}
```

### Modificaciones a Tablas Existentes

#### User

```prisma
model User {
  // ... existing fields ...

  // New relations
  superAdmin        SuperAdmin?
  preferences       UserPreferences?
  groupMemberships  UserGroupMembership[]
}
```

#### Tenant

```prisma
model Tenant {
  // ... existing fields ...

  // New relations
  settings    TenantSettings?
  userGroups  UserGroup[]
}
```

#### Subscription

```prisma
model Subscription {
  // ... existing fields ...

  // Replace planKey with relation
  planId      String?
  plan        SubscriptionPlan? @relation(fields: [planId], references: [id])

  // Deprecate old fields (keep for migration)
  planKey     String?  // Will be migrated to planId
  maxUsers    Int?     // Will come from plan
  maxProjects Int?     // Will come from plan
  allowedModules String[]?  // Will come from plan
}
```

#### Role

```prisma
model Role {
  // ... existing fields ...

  // New relations
  groupAssignments GroupRoleAssignment[]
}
```

---

## 🔐 Nuevos Permisos

### SuperAdmin Permissions

```typescript
SUPERADMIN_PERMISSIONS = {
  // Platform Management
  PLATFORM_SETTINGS_VIEW: 'superadmin.platform.settings.view',
  PLATFORM_SETTINGS_EDIT: 'superadmin.platform.settings.edit',

  // Tenant Management
  TENANT_CREATE: 'superadmin.tenant.create',
  TENANT_VIEW_ALL: 'superadmin.tenant.view_all',
  TENANT_EDIT_ANY: 'superadmin.tenant.edit_any',
  TENANT_DELETE_ANY: 'superadmin.tenant.delete_any',

  // Subscription Plans
  PLAN_CREATE: 'superadmin.plan.create',
  PLAN_EDIT: 'superadmin.plan.edit',
  PLAN_DELETE: 'superadmin.plan.delete',
  PLAN_VIEW_ALL: 'superadmin.plan.view_all',

  // Global Audit
  AUDIT_VIEW_ALL: 'superadmin.audit.view_all',

  // User Impersonation (debug)
  USER_IMPERSONATE: 'superadmin.user.impersonate',
};
```

### Tenant Admin Permissions (Updated)

```typescript
TENANT_ADMIN_PERMISSIONS = {
  // Tenant Settings
  TENANT_SETTINGS_VIEW: 'platform.tenant.settings.view',
  TENANT_SETTINGS_EDIT: 'platform.tenant.settings.edit',

  // User Groups
  GROUP_CREATE: 'platform.group.create',
  GROUP_EDIT: 'platform.group.edit',
  GROUP_DELETE: 'platform.group.delete',
  GROUP_VIEW: 'platform.group.view',
  GROUP_ASSIGN_USERS: 'platform.group.assign_users',
  GROUP_ASSIGN_ROLES: 'platform.group.assign_roles',

  // ... existing permissions ...
};
```

---

## 🎨 Frontend - Estructura de UI

### SuperAdmin Dashboard

```
/superadmin
├── /dashboard          # Overview de toda la plataforma
├── /tenants            # Lista y gestión de tenants
├── /tenants/:id        # Detalles de tenant específico
├── /plans              # Gestión de planes de suscripción
├── /plans/new          # Crear nuevo plan
├── /plans/:id/edit     # Editar plan
├── /settings           # Configuración global de plataforma
│   ├── /general        # Nombre, descripción
│   ├── /branding       # Favicon, logo global
│   ├── /seo            # SEO y metadatos
│   └── /localization   # Idiomas soportados
└── /audit              # Audit logs globales
```

### Tenant Admin Dashboard

```
/settings (dentro del tenant)
├── /general            # Nombre, slug, descripción del tenant
├── /branding           # Logo, favicon, colores del tenant
├── /members            # Gestión de miembros (existing)
├── /roles              # Gestión de roles (existing)
├── /groups             # Gestión de grupos de usuarios (NEW)
│   ├── /new            # Crear grupo
│   └── /:id            # Editar grupo, asignar usuarios/roles
├── /subscription       # Ver/cambiar plan (existing)
└── /audit              # Audit logs del tenant (existing)
```

### User Settings

```
/profile (para cualquier usuario)
├── /account            # Email, password
├── /preferences        # Theme, idioma
└── /notifications      # Configuración de notificaciones
```

---

## 🌍 Internacionalización (i18n)

### Librería

**Opción recomendada**: `next-intl` (mejor integración con Next.js 14 App Router)

### Estructura de Traducciones

```
apps/web/locales/
├── en/
│   ├── common.json          # Común (buttons, labels, etc.)
│   ├── auth.json            # Autenticación
│   ├── dashboard.json       # Dashboard
│   ├── settings.json        # Settings
│   ├── superadmin.json      # SuperAdmin específico
│   └── errors.json          # Mensajes de error
└── es/
    ├── common.json
    ├── auth.json
    ├── dashboard.json
    ├── settings.json
    ├── superadmin.json
    └── errors.json
```

### Ejemplo de Traducción

```json
// locales/en/common.json
{
  "buttons": {
    "save": "Save",
    "cancel": "Cancel",
    "delete": "Delete",
    "edit": "Edit"
  },
  "labels": {
    "name": "Name",
    "email": "Email",
    "role": "Role"
  }
}

// locales/es/common.json
{
  "buttons": {
    "save": "Guardar",
    "cancel": "Cancelar",
    "delete": "Eliminar",
    "edit": "Editar"
  },
  "labels": {
    "name": "Nombre",
    "email": "Correo electrónico",
    "role": "Rol"
  }
}
```

### Implementación

```typescript
// apps/web/src/app/[locale]/layout.tsx
import { NextIntlClientProvider } from 'next-intl';

export default async function LocaleLayout({
  children,
  params: { locale }
}: {
  children: React.node;
  params: { locale: string };
}) {
  const messages = await import(`../../locales/${locale}/common.json`);

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      {children}
    </NextIntlClientProvider>
  );
}
```

---

## 🎨 Theme System

### Implementación

**Provider**: `next-themes` (recomendado para Next.js)

### Características

- ✅ Light mode
- ✅ Dark mode
- ✅ System preference
- ✅ Persistencia en UserPreferences (BD)
- ✅ Sync entre tabs

### Estructura

```typescript
// apps/web/src/providers/theme-provider.tsx
'use client';

import { ThemeProvider as NextThemesProvider } from 'next-themes';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
```

### CSS Variables

```css
/* apps/web/src/app/globals.css */
:root {
  --background: 0 0% 100%;
  --foreground: 222.2 84% 4.9%;
  --primary: 221.2 83.2% 53.3%;
  --secondary: 210 40% 96.1%;
  /* ... */
}

.dark {
  --background: 222.2 84% 4.9%;
  --foreground: 210 40% 98%;
  --primary: 217.2 91.2% 59.8%;
  --secondary: 217.2 32.6% 17.5%;
  /* ... */
}
```

---

## 🔄 Flujos de Usuario

### Flujo 1: SuperAdmin crea tenant

1. SuperAdmin accede a `/superadmin/tenants`
2. Click "Create Tenant"
3. Completa form:
   - Slug
   - Name
   - Admin email
   - Admin password
   - Plan de suscripción (dropdown de planes)
4. Submit
5. Backend:
   - Crea tenant
   - Crea admin user
   - Crea subscription (linked to SubscriptionPlan)
   - Crea TenantSettings con defaults
   - Crea admin role con permisos
6. Redirect a `/superadmin/tenants/:id`

### Flujo 2: Tenant Admin edita branding

1. Tenant Admin accede a `/settings/branding`
2. Sube logo → S3/Supabase Storage
3. Elige colores primario/secundario
4. Sube favicon
5. Submit
6. Backend actualiza `TenantSettings`
7. Frontend refleja cambios en toda la app del tenant

### Flujo 3: Tenant Admin crea grupo de usuarios

1. Accede a `/settings/groups`
2. Click "Create Group"
3. Nombre: "Developers"
4. Descripción: "Development team members"
5. Submit → Grupo creado
6. Click en grupo → Ver detalles
7. Tab "Members": Agrega users (checkbox list)
8. Tab "Roles": Asigna roles al grupo
9. Submit
10. Backend crea `UserGroupMembership` y `GroupRoleAssignment`
11. Los usuarios del grupo heredan los permisos de los roles asignados

### Flujo 4: Usuario cambia theme e idioma

1. Usuario accede a `/profile/preferences`
2. Selecciona Theme: "Dark"
3. Selecciona Language: "Español"
4. Submit
5. Backend actualiza `UserPreferences`
6. Frontend:
   - `next-themes` cambia a dark mode
   - `next-intl` cambia a español
   - Recarga traducciones
7. Cambios persisten en siguientes sesiones

---

## 📦 Dependencias Nuevas

### Backend

```json
{
  // No new dependencies needed
}
```

### Frontend

```json
{
  "next-intl": "^3.4.0",
  "next-themes": "^0.2.1"
}
```

---

## 🚀 Plan de Implementación

### Sprint 1: Base de Datos (1 día)

- [ ] Diseñar schema completo en Prisma
- [ ] Crear migración
- [ ] Seeds para:
  - SuperAdmin inicial
  - SubscriptionPlans (migrar hardcoded)
  - PlatformSettings defaults
- [ ] Ejecutar migración
- [ ] Verificar integridad

### Sprint 2: Backend SuperAdmin (1 día)

- [ ] Middleware `requireSuperAdmin`
- [ ] Router `superadmin.ts`
  - Platform settings CRUD
  - Subscription plans CRUD
  - Tenant management
- [ ] Tests de permisos

### Sprint 3: Backend Tenant Admin (1 día)

- [ ] Router `tenant-settings.ts`
- [ ] Router `user-groups.ts`
- [ ] Router `user-preferences.ts`
- [ ] Tests de grupos y preferencias

### Sprint 4: i18n (0.5 días)

- [ ] Setup `next-intl`
- [ ] Crear estructura de locales
- [ ] Traducir páginas principales (EN/ES)
- [ ] Language switcher component

### Sprint 5: Themes (0.5 días)

- [ ] Setup `next-themes`
- [ ] CSS variables para light/dark
- [ ] Theme switcher component
- [ ] Integrar con UserPreferences

### Sprint 6: Frontend SuperAdmin (1 día)

- [ ] SuperAdmin dashboard
- [ ] Platform settings UI
- [ ] Subscription plans management UI
- [ ] Tenant management UI

### Sprint 7: Frontend Tenant Admin (1 día)

- [ ] Tenant settings UI
- [ ] User groups UI
- [ ] Group assignments UI

### Sprint 8: Testing & Docs (0.5 días)

- [ ] Integration tests
- [ ] E2E tests
- [ ] Documentation
- [ ] Migration guide

**Total estimado**: 6-7 días de desarrollo

---

## 📋 Checklist de Completitud

### Base de Datos

- [ ] Schema diseñado
- [ ] Migración creada
- [ ] Seeds ejecutados
- [ ] Relaciones verificadas

### Backend

- [ ] SuperAdmin middleware
- [ ] SuperAdmin routers
- [ ] Tenant settings router
- [ ] User groups router
- [ ] User preferences router
- [ ] Permisos actualizados
- [ ] Tests de integración

### Frontend

- [ ] i18n configurado (EN/ES)
- [ ] Themes configurados (Light/Dark)
- [ ] SuperAdmin dashboard
- [ ] Platform settings UI
- [ ] Plans management UI
- [ ] Tenant settings UI
- [ ] Groups management UI
- [ ] User preferences UI

### Documentación

- [ ] API documentation
- [ ] User guide (SuperAdmin)
- [ ] User guide (Tenant Admin)
- [ ] Migration guide
- [ ] CLAUDE.md actualizado

---

**Documento creado**: 2025-12-14
**Próxima revisión**: Después de cada sprint
