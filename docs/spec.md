# spec.md — Especificación MVP (Kameleon Suite)

**Objetivo del MVP:** entregar una suite multi-tenant con _Platform Core_ completo + **módulo Projects** usable (tickets + estados + kanban), con RBAC, auditoría, módulos habilitables, worker con al menos un job real y despliegue a _staging_ y _production_.

Este documento traduce la **Constitution** en requisitos verificables.

---

## 1) Alcance del MVP

### 1.1 Incluye

**Plataforma (Control Plane)**

- Multi-tenant (Tenant/Empresa)
- Autenticación (AuthN) _pluggable_ (no Supabase Auth)
- Membresías (User ↔ Tenant)
- RBAC por tenant (roles, permisos, scopes)
- Habilitación de módulos por tenant (TenantModules)
- Suscripciones/planes (mínimo viable: gating de módulos y límites básicos)
- Auditoría (AuditLog) para acciones críticas
- Seeds demo (tenant + admin + roles básicos)

**Módulo Projects (Data Plane)**

- Proyectos
- Tickets/Tasks con estado
- Kanban básico
- Asignación (owner/assignee)
- Comentarios (mínimo viable)
- Permisos específicos del módulo
- Eventos/auditoría para cambios de estado y asignaciones

**Worker**

- BullMQ + Redis
- Al menos 1 job real (p.ej. notificación al asignar ticket o digest diario)

**Storage**

- Supabase Storage para adjuntos (mínimo: adjuntar archivo a ticket)
- Metadatos en Postgres

**Entrega**

- Dev local reproducible
- Staging y Production desplegados
- CI/CD mínimo y smoke tests

### 1.2 No incluye (MVP)

- API pública para terceros
- Marketplace público de extensiones
- ERP completo (contabilidad avanzada, inventario complejo)
- RRHH completo
- Multi-region / data residency

---

## 2) Personas, roles y objetivos (producto)

### 2.1 Personas

- **Owner/Admin del Tenant**: crea tenant, invita usuarios, define roles, habilita módulos.
- **Manager**: gestiona proyectos y tickets del equipo.
- **Member**: trabaja en tickets asignados y comenta.

### 2.2 Objetivos MVP

- Probar que la suite funciona como “plataforma”: multi-tenant + RBAC + módulos habilitables.
- Probar que un módulo de negocio se integra sin duplicar infra (tenancy/authz/audit).
- Validar flujo completo: login → elegir tenant → usar Projects → auditoría → job/worker → storage.

---

## 3) Requisitos funcionales

### 3.1 Tenancy

**RF-TEN-01** Resolver tenant por subdominio (`{slug}.…`) y permitir override interno por header `X-Tenant-Slug`.

- Si no hay tenant resoluble → error temprano.
- Toda operación usa el tenant del contexto, no del input del cliente.

**RF-TEN-02** Selector de tenant en UI (si usuario pertenece a varios tenants).

**RF-TEN-03** Aislamiento: un usuario no puede ver datos de otro tenant.

### 3.2 Identidad (AuthN)

**RF-AUTH-01** Login/logout funcional en web.
**RF-AUTH-02** Sesión disponible en backend (ctx.user) y frontend (current user).
**RF-AUTH-03** Invitaciones a tenant (mínimo viable): el admin invita, el usuario acepta y se crea membership.

> Nota: el mecanismo exacto (Better Auth/Auth.js/OIDC) es elección de implementación, pero debe cumplir estos RF.

### 3.3 Membresías y administración del tenant

**RF-MEM-01** Crear tenant (solo super-admin interno o flujo inicial).
**RF-MEM-02** Invitar usuario por email (estado: invited/active/suspended).
**RF-MEM-03** Asignar rol a membership.
**RF-MEM-04** Listar miembros del tenant y su rol.

### 3.4 RBAC (AuthZ)

**RF-RBAC-01** Catálogo de permisos central (platform + projects).
**RF-RBAC-02** Roles por tenant: crear/editar/eliminar roles.
**RF-RBAC-03** Asignar permisos a roles.
**RF-RBAC-04** Enforcement en backend:

- Mutaciones requieren permiso explícito.
- Lecturas sensibles requieren permiso.
  **RF-RBAC-05** Scopes:
- `own` y `all` en Projects (mínimo).
- `team` reservado.

### 3.5 Módulos habilitables y suscripciones

**RF-MOD-01** Tabla/entidad TenantModules: habilitar/deshabilitar módulos por tenant.
**RF-MOD-02** UI: menú dinámico según módulos habilitados.
**RF-SUB-01** Plan/Subscription mínimo:

- Define plan actual del tenant.
- Gating de módulos según plan.
- Límite mínimo (ej. número de usuarios o proyectos) con enforcement backend.

### 3.6 Auditoría

**RF-AUD-01** Registrar eventos para:

- cambios en roles/permisos
- invitaciones y cambios de membership
- habilitar/deshabilitar módulos
- creación/edición de Projects y Tickets
- cambios de estado y asignaciones en Tickets
  **RF-AUD-02** UI: vista de audit log por tenant (filtrable por acción y fecha).

### 3.7 Projects (módulo)

#### 3.7.1 Entidades

**RF-PROJ-01** CRUD de Project (mínimo: create, list, update, archive).
**RF-TICK-01** CRUD de Ticket (create, list, update, delete opcional; preferible archive).
**RF-TICK-02** Workflow de estado (mínimo: Backlog → In Progress → Done).
**RF-TICK-03** Kanban por proyecto (columnas por estado).
**RF-TICK-04** Asignar ticket a usuario del tenant.
**RF-TICK-05** Comentarios en ticket (create/list).

#### 3.7.2 Permisos mínimos (catálogo)

- `projects.project.read`
- `projects.project.write`
- `projects.ticket.read`
- `projects.ticket.write`
- `projects.ticket.assign`
- `projects.ticket.move_state`

#### 3.7.3 Scopes (mínimo)

- `projects.ticket.read.own` / `projects.ticket.read.all`
- `projects.ticket.write.own` / `projects.ticket.write.all`

### 3.8 Storage (adjuntos)

**RF-FILE-01** Subir archivo a Supabase Storage y crear metadata en DB.
**RF-FILE-02** Asociar archivo a Ticket.
**RF-FILE-03** Descargar/visualizar archivo con autorización (mínimo: mismo tenant).

### 3.9 Worker / notificaciones

**RF-WORK-01** Al asignar ticket → encolar job de notificación (in-app o email dummy).
**RF-WORK-02** UI: centro de notificaciones mínimo (opcional MVP; si no, al menos log de notificación y auditoría).

---

## 4) Requisitos no funcionales

### 4.1 Seguridad

- Fail closed: sin tenant o sin permiso ⇒ error.
- Secrets gestionados por entorno (nunca en repo).
- Rate limiting básico (opcional MVP, recomendado).

### 4.2 Calidad y testing

- Unit tests para tenancy/authz helpers.
- Integration tests para procedimientos críticos (create/list tickets).
- Smoke test en deploy: login + listar proyectos.

### 4.3 Observabilidad

- Logs estructurados con `requestId`, `tenantId`, `userId`.
- Métricas básicas del worker: jobs procesados, fallidos.

### 4.4 Rendimiento (mínimo)

- Paginación en listas principales (projects, tickets).
- Índices en `(tenant_id, created_at)` y claves frecuentes.

---

## 5) Arquitectura y módulos (implementación)

### 5.1 Apps

- `apps/web` (Next.js UI)
- `apps/api` (tRPC server)
- `apps/worker` (BullMQ jobs)

### 5.2 Packages

- `packages/platform-types`: catálogo permisos, DTOs, eventos, enums
- `packages/platform-tenancy`: resolver tenant + contexto
- `packages/platform-authz`: RBAC/ownership helpers + policies
- `packages/platform-audit`: auditoría (emit/record)
- `packages/db`: Prisma schema, migraciones, client

### 5.3 Contratos internos (tRPC)

Cada módulo expone routers internos. Ejemplos mínimos:

**Platform**

- `auth.*` (session, currentUser)
- `tenant.*` (getCurrent, listMyTenants)
- `membership.*` (invite, list, changeRole)
- `rbac.*` (listRoles, upsertRole, assignPermissions)
- `modules.*` (getEnabled, setEnabled)
- `subscription.*` (getPlan, setPlan, getUsage)

**Projects**

- `projects.list/create/update/archive`
- `tickets.list/create/update/moveState/assign`
- `comments.list/create`
- `files.upload/linkToTicket/listForTicket`

---

## 6) UX / Pantallas mínimas (web)

### 6.1 Autenticación

- Login
- (Opcional) Registro (si el modelo lo permite)
- Aceptar invitación

### 6.2 Shell tenant-aware

- Sidebar con módulos habilitados
- Topbar con selector de tenant y perfil

### 6.3 Settings (Platform)

- Miembros del tenant (listar/invitar/asignar rol)
- Roles y permisos
- Módulos (habilitar/deshabilitar)
- Suscripción/plan (vista y cambio manual en MVP)
- Auditoría (tabla con filtros)

### 6.4 Projects

- Lista de proyectos
- Detalle de proyecto con tablero Kanban
- Crear/editar proyecto
- Crear/editar ticket
- Asignar ticket
- Comentarios
- Adjuntos

---

## 7) Datos (modelo mínimo — conceptual)

### 7.1 Platform

- Tenant(id, slug, name, plan, created_at)
- User(id, email, name, created_at)
- Membership(id, tenant_id, user_id, role_id, status, created_at)
- Role(id, tenant_id, name)
- Permission(id, key, description, module)
- RolePermission(role_id, permission_id)
- TenantModule(tenant_id, module_key, enabled)
- Subscription(tenant_id, plan_key, status, renew_at?)
- AuditLog(id, tenant_id, user_id, action, entity_type, entity_id, before, after, request_id, created_at)
- Notification(id, tenant_id, user_id, type, payload, read_at, created_at) _(si se implementa)_

### 7.2 Projects

- Project(id, tenant_id, name, description, status, created_at)
- Ticket(id, tenant_id, project_id, title, description, state, priority, owner_user_id, assignee_user_id, created_at)
- TicketComment(id, tenant_id, ticket_id, user_id, body, created_at)
- File(id, tenant_id, bucket, path, filename, mime, size, created_at)
- TicketFile(ticket_id, file_id)

---

## 8) Aceptación del MVP (Definition of “MVP Done”)

El MVP se considera listo cuando:

1. Un usuario puede:

- autenticarse
- entrar a un tenant
- ver el módulo Projects si está habilitado
- crear proyecto y tickets
- mover tickets en kanban
- asignar tickets
- adjuntar archivo

2. RBAC funciona:

- un miembro sin permisos no puede ejecutar mutaciones restringidas

3. Auditoría:

- se registran acciones clave (roles, módulos, tickets)

4. Worker:

- el job de notificación se encola y procesa

5. Despliegue:

- staging y prod operativos
- smoke test pasa en staging y prod
