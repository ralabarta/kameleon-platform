# Kameleon Suite – Constitution

> Este documento es la “constitución” del proyecto.  
> Si una decisión contradice este documento, **se actualiza aquí primero** (vía ADR) o se considera un bug de arquitectura.

## 1. Visión del producto

Kameleon Suite es una **suite empresarial modular** (estilo Odoo) para operar organizaciones: CRM, Proyectos, ERP, RRHH, Documentos, Notificaciones, Reportes e IA.

Características base (siempre presentes):

- **Multi-tenant** (empresas/organizaciones separadas)
- **Roles y permisos** (RBAC con scopes)
- **Suscripciones y módulos habilitables**
- **Auditoría** (trazabilidad de acciones)
- **Arquitectura extensible** para agregar módulos y reutilizarlos en nuevas aplicaciones

## 2. Principios no negociables

1. **Aislamiento multi-tenant por diseño**

- Toda entidad de negocio incluye `tenant_id`.
- Ninguna operación de lectura/escritura ocurre sin tenant resuelto.
- El “tenant context” existe a nivel request y es obligatorio.

2. **AuthN pluggable / AuthZ propio**

- La autenticación (AuthN) puede cambiar (proveedor, estrategia).
- La autorización (AuthZ), permisos y políticas son responsabilidad del dominio y permanecen estables.

3. **Módulos como unidades independientes**

- Cada módulo declara:
  - permisos (catálogo)
  - rutas UI
  - endpoints internos (tRPC)
  - jobs (worker)
  - migraciones/entidades
  - eventos (para audit/notif/reporting)
- El core no depende de módulos; los módulos dependen del core.

4. **tRPC es una API interna**

- No hay API pública temprana. tRPC prioriza DX y velocidad.
- La arquitectura debe permitir, en el futuro, exponer REST/OpenAPI sin reescritura masiva (no es prioridad MVP).

5. **Seguridad por defecto**

- “Fail closed”: sin tenant o sin permiso ⇒ acceso denegado.
- Principio de mínimo privilegio: permisos explícitos, sin “allow all” por omisión.

6. **Observabilidad desde el día 1**

- Todo log incluye `requestId`, `tenantId` y, cuando aplique, `userId`.
- Auditoría registra acciones críticas y cambios relevantes.

## 3. Alcance y no-alcance (para evitar deriva)

### Incluido (MVP)

- Plataforma: tenants, usuarios, memberships, roles/permisos, módulos habilitables, suscripciones (mínimo), auditoría
- 1 módulo de negocio (mínimo): **Projects** (proyectos + tickets + kanban)
- Worker con al menos 1 flujo real (notificación o tarea programada)
- Storage base (Supabase Storage) con metadatos en DB

### No incluido (MVP)

- API pública para terceros
- Contabilidad completa “enterprise-grade”
- Marketplace público de extensiones (solo manifest interno)
- Multi-region / data residency

## 4. Arquitectura de alto nivel

- **Monorepo** con tres aplicaciones:
  - `apps/web` (Next.js UI)
  - `apps/api` (Servidor API interno: tRPC)
  - `apps/worker` (BullMQ jobs)
- **DB**: Postgres (Supabase) + Prisma en `packages/db`
- **Storage**: Supabase Storage (archivos) + metadatos en Postgres
- **Redis**: para colas y rate limiting (si aplica)

### Capas

- **Platform Core (Control Plane)**: tenants, auth, RBAC, suscripciones, habilitación de módulos, auditoría
- **Módulos de negocio (Data Plane)**: Projects, CRM, ERP, HR, Docs, Notifications, Reporting, AI

## 5. Modelo de tenancy

### Definiciones

- **Tenant**: empresa/organización propietaria de datos.
- **Membership**: relación User↔Tenant con role(s) y estado (activo/invitado/suspendido).

### Resolución de tenant

Orden recomendado:

1. Subdominio: `{tenant}.kameleon.app`
2. Header interno: `X-Tenant-Slug` / `X-Tenant-Id` (para pruebas o integraciones internas)

Regla:

- Si no se puede resolver tenant ⇒ **400/404** según convención, sin tocar datos.

### Regla de base de datos

- Toda tabla de negocio tiene `tenant_id` (UUID).
- Índices compuestos típicos: `(tenant_id, id)`, `(tenant_id, created_at)`, y según entidad.

## 6. Autorización (RBAC) y permisos

### Formato de permisos

`{module}.{resource}.{action}.{scope?}`

Ejemplos:

- `projects.ticket.read.own`
- `projects.ticket.write.all`
- `crm.lead.convert`
- `platform.user.invite`

### Scopes estándar

- `own`: recursos donde `owner_user_id == currentUserId`
- `all`: todos los recursos del tenant
- `team`: reservado para fase posterior (equipo/departamento)

### Reglas

- Un endpoint o acción **siempre** declara el permiso requerido.
- “Admin” se modela como rol con permisos amplios (no hardcodear superusers).

## 7. Auditoría

Se registra para acciones críticas:

- creación/eliminación/actualización de entidades clave
- cambios de estado (workflows)
- asignaciones (owner/assignee)
- cambios de roles/permisos/suscripción
- accesos a documentos sensibles (si aplica)

Formato mínimo:

- `tenantId`, `userId`, `action`, `entityType`, `entityId`, `before`, `after`, `requestId`, `timestamp`

## 8. Eventos y jobs

- Las operaciones de negocio emiten **eventos de dominio** (internos).
- El worker procesa:
  - notificaciones (in-app/email)
  - tareas programadas
  - generación de reportes o PDFs (futuro)
- Los eventos alimentan auditoría y reporting.

## 9. Convenciones de repositorio

Estructura esperada:

- `apps/` – aplicaciones deployables
- `packages/` – librerías reutilizables (la “plataforma”)
- `docs/` – decisiones (ADRs) y documentación de arquitectura
- `infra/` – tooling local y scripts

Regla:

- El core reusable vive en `packages/platform-*`.
- Un módulo nuevo debe evitar duplicar lógica de tenancy/authz/audit.

## 10. Calidad: pruebas, migrations, revisión

### Pruebas mínimas por feature

- unit tests para lógica de permisos/tenancy
- test de integración para endpoints críticos
- smoke test (login + listar recurso) para deploy

### Migraciones

- Toda entidad nueva => migración + seed (cuando aplique)
- No se aceptan cambios manuales en DB sin migración.

### Revisiones

- PR sin permisos/audit donde corresponda ⇒ no se mergea.
- PR que toca multi-tenant ⇒ requiere revisión de “data isolation”.

## 11. Despliegue y entornos

- Entornos: `dev` (local), `staging`, `prod`
- DB/Storage: Supabase (staging y prod)
- `apps/api` y `apps/worker` escalan de forma independiente.
- Las migraciones se ejecutan antes de arrancar el `api` en cada deploy.

## 12. Proceso de cambios (ADRs)

Cualquier cambio significativo requiere ADR:

- estrategia multi-tenant
- modelo de permisos
- elección de frameworks base
- cambios en contracts de módulos
- cambios en esquema de auth

Ubicación: `docs/adr/NNNN-titulo.md`

---

## Apéndice A – Checklist para un nuevo módulo

1. Definir `moduleKey` y propósito
2. Definir catálogo de permisos
3. Definir entidades (todas con `tenant_id`)
4. Definir routers (tRPC) y políticas de acceso
5. Definir UI routes y navegación (solo si el módulo está habilitado)
6. Emitir eventos + auditoría para acciones críticas
7. Añadir jobs si aplica
8. Tests mínimos + seeds
9. Actualizar docs (manifest + permisos)  
   """

agents_backend = """# Agents.md (Backend) – Kameleon Suite

Este documento guía a personas (y agentes) que trabajan en **apps/api** y **apps/worker**.  
Objetivo: mantener consistencia, seguridad multi-tenant y velocidad sin degradar el dominio.

## 1) Contexto rápido

- API interna: **tRPC** (sin API pública temprana).
- DB: Postgres (Supabase) via Prisma (`packages/db`).
- Multi-tenant obligatorio: `tenant_id` en toda entidad de negocio.
- AuthZ: RBAC propio + scopes (own/all; team futuro).
- Auditoría y eventos: transversales (no “a mano” por endpoint).

## 2) Reglas de oro (NO romper)

1. **Nunca** ejecutar queries sin filtro por tenant.
2. **Nunca** aceptar `tenant_id` desde el cliente en create/update como fuente de verdad.
3. **Siempre** resolver tenant al inicio del request y guardarlo en `TenantContext`.
4. **Siempre** declarar el permiso requerido para mutaciones y lecturas sensibles.
5. **Siempre** auditar acciones críticas.

Si una regla estorba, se propone un ADR. No se “ataja”.

## 3) Estructura y responsabilidades

- `apps/api`: servidor tRPC + capas de dominio.
- `apps/worker`: BullMQ processors (jobs).
- `packages/platform-tenancy`: resolver tenant + contexto por request.
- `packages/platform-authz`: checks RBAC + ownership helpers.
- `packages/platform-audit`: emisión de eventos/audit.
- `packages/db`: Prisma schema, migraciones, client.

## 4) Patrones obligatorios

### 4.1 Tenant resolution

- Fuente primaria: subdominio
- Fuente secundaria: header `X-Tenant-Slug` (solo interno)
- Si no hay tenant ⇒ error temprano (no tocar DB).

### 4.2 DB access

- Usar un “DB client tenant-aware” (wrapper o middleware) que:
  - auto-inserta `tenant_id` en creates
  - auto-filtra `tenant_id` en reads/updates/deletes
- Si por diseño hay una tabla global, se documenta y se revisa.

### 4.3 AuthN y AuthZ

- AuthN: sesión/claims (pluggable)
- AuthZ: `requirePermission(permission)` + scopes (own/all)
- No hardcodear admins; se modelan con roles/permisos.

### 4.4 Auditoría

- Para mutaciones: audit event siempre que afecte entidades clave.
- `before/after` cuando el costo sea razonable (si es pesado, usar diff o metadata).

### 4.5 Eventos

- Emite eventos de dominio para:
  - notificaciones
  - reportes
  - auditoría extendida
- El worker consume eventos/jobs; el API no debe bloquearse con tareas largas.

## 5) Cómo añadir un nuevo módulo (backend)

1. Crear paquete del módulo (según convención vigente).
2. Definir permisos en `packages/platform-types` (catálogo central).
3. Añadir modelos Prisma (con `tenant_id`) + migración.
4. Implementar router tRPC del módulo:
   - aplicar `tenantProcedure` + `permissionProcedure`
5. Añadir auditoría en mutaciones críticas.
6. Emitir eventos de dominio cuando aplique.
7. Añadir seeds mínimas (roles/permisos demo del módulo).
8. Tests (unit + integración).
9. Actualizar manifest del módulo y docs.

## 6) Convenciones de naming

- `tenantId`, `userId`, `requestId` (camelCase)
- Permisos: `module.resource.action.scope`
- Eventos: `module.entity.action` (ej: `projects.ticket.assigned`)

## 7) Errores y validación

- Validación: Zod (inputs de procedures).
- Errores:
  - `UNAUTHORIZED` si no hay sesión válida
  - `FORBIDDEN` si falta permiso
  - `NOT_FOUND` si el recurso no existe en el tenant
  - `BAD_REQUEST` para input inválido o tenant faltante

## 8) Jobs (worker)

- Todo job debe ser idempotente si es posible.
- Retries con backoff.
- Logs por job con `tenantId` cuando aplique.

## 9) Migrations y seeds

- Una migración por cambio coherente.
- Seeds deben permitir levantar demo:
  - tenant demo, usuario admin demo, roles base, permisos básicos.

## 10) Checklist de PR (backend)

- [ ] Tenant enforcement verificado
- [ ] Permisos declarados y probados
- [ ] Auditoría para mutaciones críticas
- [ ] Migración incluida (si cambió DB)
- [ ] Tests mínimos añadidos/actualizados
- [ ] Docs/manifest actualizado (si aplica)
