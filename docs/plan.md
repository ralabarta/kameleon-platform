# plan.md — Plan de ejecución hacia el MVP

Este plan deriva de `spec.md` y define **fases, entregables, dependencias y criterios de salida**.  
No incluye código; define qué construir y en qué orden.

---

## 1) Estrategia general (big picture)

- Primero se consolida el **Control Plane** (tenancy, auth, RBAC, módulos, audit) porque todo módulo futuro depende de ello.
- Luego se implementa un **módulo real (Projects)** para validar la arquitectura.
- Se añade **worker + storage** temprano para evitar rediseños cuando aparezcan adjuntos/notificaciones.
- Se despliega a **staging** antes de “pulir” para obtener feedback real.

---

## 2) Fases y entregables

### Fase A — Base del repositorio y entorno reproducible

**Objetivo:** repo listo y entorno dev confiable.

**Entregables**

- Monorepo con estructura final (`apps/*`, `packages/*`, `docs/*`, `infra/*`)
- Estándares (TS strict, lint/format, convenciones)
- Infra local (Postgres + Redis) y scripts de arranque
- Documentación base (constitution + agentes + ADRs iniciales)

**Salida (Exit criteria)**

- Cualquier dev levanta web/api/worker + DB/Redis con un comando.
- CI básica (lint + typecheck) funcionando.

---

### Fase B — Integración del boilerplate (aceleración sin lock-in)

**Objetivo:** acelerar UI/infra sin adoptar dominio ajeno.

**Entregables**

- `apps/web` (Next) corriendo con layout base y shadcn
- `apps/api` (tRPC server) corriendo separado de Next
- `packages/db` con Prisma operativo
- “Hello tenant” endpoint/procedure (prueba de wiring)

**Salida**

- Web consume un procedimiento tRPC desde api.
- Migraciones/seed ejecutan correctamente.

---

### Fase C — Platform Core (Control Plane) completo

**Objetivo:** multi-tenant + auth + RBAC + módulos + audit.

**Entregables**

- Tenancy: resolver tenant + contexto por request
- AuthN: login/logout y sesión
- Memberships: invitar, aceptar, listar, asignar roles
- RBAC: catálogo permisos + roles por tenant + enforcement
- TenantModules: habilitar/deshabilitar + menú dinámico UI
- Subscription mínima: plan + gating + límite básico
- AuditLog: registro + viewer UI

**Salida**

- Un admin crea tenant, invita usuario, asigna rol.
- Un rol sin permiso no puede ejecutar una mutación protegida.
- Audit registra cambios de roles y módulos.

---

### Fase D — Worker + eventos mínimos

**Objetivo:** operación asíncrona real y patrón de eventos.

**Entregables**

- Worker separado (BullMQ + Redis)
- Job real (notificación por asignación de ticket o equivalente)
- Logs y reintentos básicos

**Salida**

- Se encola job desde API y se procesa en worker.
- Jobs fallidos quedan registrados y reintentan.

---

### Fase E — Módulo Projects (MVP)

**Objetivo:** primer módulo completo y usable.

**Entregables**

- Project CRUD (mínimo)
- Ticket CRUD + workflow + kanban
- Asignaciones y comentarios
- Permisos del módulo aplicados
- Auditoría de acciones clave
- (Opcional) Notificación en asignación (ya cubierto por fase D)

**Salida**

- Usuario con permisos gestiona proyectos y tickets.
- Usuario sin permisos recibe FORBIDDEN.
- Kanban funciona y respeta tenant.

---

### Fase F — Storage (Supabase) y adjuntos

**Objetivo:** adjuntar archivos a tickets con control de acceso.

**Entregables**

- Integración Supabase Storage
- Metadata en DB
- UI para subir/mostrar adjuntos en ticket

**Salida**

- Subir archivo y verlo/descargarlo en el mismo tenant.
- Acceso denegado entre tenants.

---

### Fase G — Deploy, staging/prod y hardening mínimo

**Objetivo:** MVP desplegado y operable.

**Entregables**

- Config de entornos (staging/prod)
- CI/CD: build, migrate, deploy
- Smoke tests
- Observabilidad mínima (logs/alertas)
- Backups DB (por proveedor) + política

**Salida**

- Staging y prod disponibles.
- Smoke test pasa en ambos.

---

## 3) Orden recomendado (dependencias)

- A → B → C → (D en paralelo con E) → F → G
- No iniciar Projects (E) sin: tenancy + auth + RBAC (C).
- No iniciar adjuntos (F) sin: tenant enforcement + permisos + metadata (C+E).

---

## 4) Riesgos y mitigaciones (en el plan)

- **Riesgo:** “olvidar tenant_id” en queries → **Mitigación:** db client tenant-aware + checklist PR.
- **Riesgo:** permisos inconsistentes → **Mitigación:** catálogo central en `platform-types`.
- **Riesgo:** worker no idempotente → **Mitigación:** diseño de jobs con claves y reintentos.
- **Riesgo:** deuda UI por falta de patrones → **Mitigación:** DataTable + Form pattern desde fase B.

---

## 5) Criterios de salida global (MVP listo)

MVP listo cuando se cumple el “MVP Done” de `spec.md` y pasa el checklist en `checklists.md`.
