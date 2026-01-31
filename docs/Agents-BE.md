Agents.md (Backend) – Kameleon Suite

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
