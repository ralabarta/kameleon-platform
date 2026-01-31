# tasks.md — Tareas granulares para alcanzar el MVP

Convención: cada tarea tiene **ID**, **tipo** (FE/BE/INFRA/PROD/DOC), **dependencias** y **resultado**.

---

## EPIC 0 — Gestión y alineación (PROD/DOC)

### T-0001 (PROD) Definir alcance MVP y prioridades

- Dep: —
- Resultado: backlog priorizado + criterios de MVP.

### T-0002 (DOC) Crear `/docs/adr/` y ADRs iniciales

- Dep: —
- Resultado: ADRs para monorepo, tenancy, auth, RBAC, storage.

### T-0003 (PROD) Definir DoD y checklist de PR

- Dep: —
- Resultado: DoD en docs + plantilla PR.

---

## EPIC 1 — Repo & Monorepo foundation (INFRA/DOC)

### T-0101 (INFRA) Crear estructura de carpetas final

- Dep: T-0001
- Resultado: `apps/*`, `packages/*`, `infra/*`, `docs/*`.

### T-0102 (INFRA) Configurar workspace manager (pnpm) y monorepo tool (Turbo/Nx)

- Dep: T-0101
- Resultado: commands `dev`, `build`, `lint`, `test` a nivel root.

### T-0103 (INFRA) Configurar TypeScript strict + eslint/formatter

- Dep: T-0102
- Resultado: lint y typecheck pasan en vacío.

### T-0104 (DOC) Documentar scripts y estructura en README

- Dep: T-0102
- Resultado: onboarding rápido.

---

## EPIC 2 — Infra local reproducible (INFRA)

### T-0201 (INFRA) Crear docker compose: Postgres + Redis

- Dep: T-0102
- Resultado: servicios levantan y persisten datos.

### T-0202 (INFRA) Crear scripts: start/stop/reset db

- Dep: T-0201
- Resultado: `db:reset` deja DB en estado demo.

### T-0203 (INFRA) Estandarizar env vars (dev/staging/prod)

- Dep: T-0201
- Resultado: `.env.example` por app.

---

## EPIC 3 — Bootstrap (boilerplate) Web/API/DB (FE/BE/INFRA)

### T-0301 (INFRA) Integrar base Next en `apps/web`

- Dep: EPIC 1
- Resultado: web corre con layout inicial.

### T-0302 (BE) Integrar servidor tRPC en `apps/api` (independiente)

- Dep: EPIC 1
- Resultado: api corre y responde healthcheck.

### T-0303 (BE) Crear `packages/db` (Prisma) y conectar a Postgres local

- Dep: T-0201
- Resultado: migraciones/seed ejecutan.

### T-0304 (FE) Conectar web → api por tRPC (primer query)

- Dep: T-0301, T-0302
- Resultado: vista simple muestra respuesta del api.

### T-0305 (FE) Integrar shadcn/ui + patrones base (layout, DataTable skeleton)

- Dep: T-0301
- Resultado: componentes base disponibles.

---

## EPIC 4 — Platform Core: Tenancy (BE/FE/DOC)

### T-0401 (BE) Implementar resolver de tenant (subdominio + header)

- Dep: T-0302
- Resultado: `ctx.tenant` siempre presente o error.

### T-0402 (BE) Implementar TenantContext (request-scoped)

- Dep: T-0401
- Resultado: helpers obtienen tenant sin pasarlo manualmente.

### T-0403 (BE) Implementar db enforcement tenant-aware (política)

- Dep: T-0303, T-0402
- Resultado: queries/creates aplican `tenant_id` por defecto.

### T-0404 (FE) Tenant selector UI + persistencia

- Dep: auth básico (EPIC 5) y `listMyTenants`
- Resultado: usuario cambia tenant y se refresca data.

---

## EPIC 5 — Platform Core: AuthN (BE/FE)

### T-0501 (PROD) Elegir proveedor AuthN (Better Auth / Auth.js) y documentar

- Dep: T-0001
- Resultado: ADR y decisión final.

### T-0502 (BE) Implementar sesión/identidad en api (ctx.user)

- Dep: T-0501, T-0302
- Resultado: procedures protegidos pueden validar login.

### T-0503 (FE) Pantallas auth: login/logout

- Dep: T-0501, T-0301
- Resultado: login funcional.

### T-0504 (BE) Procedures: currentUser, listMyTenants

- Dep: T-0502, T-0401
- Resultado: UI puede cargar shell tenant-aware.

---

## EPIC 6 — Platform Core: Memberships (BE/FE)

### T-0601 (BE) Modelo membership + estados (invited/active/suspended)

- Dep: T-0303
- Resultado: migración y seed.

### T-0602 (BE) Invitar usuario al tenant

- Dep: T-0601, RBAC base (EPIC 7)
- Resultado: invitación persistida y auditable.

### T-0603 (BE) Aceptar invitación

- Dep: T-0602
- Resultado: membership active.

### T-0604 (FE) UI miembros: listar, invitar, cambiar rol

- Dep: T-0602, T-0603, EPIC 7
- Resultado: admin gestiona miembros.

---

## EPIC 7 — Platform Core: RBAC + catálogo de permisos (BE/FE/DOC)

### T-0701 (DOC) Definir catálogo de permisos inicial (platform + projects)

- Dep: T-0001
- Resultado: lista en `platform-types`.

### T-0702 (BE) Modelos Role/Permission/RolePermission por tenant

- Dep: T-0303, T-0701
- Resultado: migración y seed (Admin, Manager, Member).

### T-0703 (BE) Middleware/procedure wrapper `requirePermission`

- Dep: T-0702, T-0502
- Resultado: enforcement estándar.

### T-0704 (FE) Helpers UI `can(permission)` y guard de rutas

- Dep: T-0703, T-0504
- Resultado: UI oculta acciones sin permiso.

### T-0705 (FE) UI Roles y permisos (crear rol, asignar permisos)

- Dep: T-0702
- Resultado: admin edita roles.

---

## EPIC 8 — Platform Core: TenantModules + Subscription gating (BE/FE)

### T-0801 (BE) Modelo TenantModule + procedures enable/disable

- Dep: T-0303, T-0401
- Resultado: habilitación persistida.

### T-0802 (FE) Menú dinámico según módulos habilitados

- Dep: T-0801, T-0504
- Resultado: shell muestra solo módulos enabled.

### T-0803 (BE) Modelo Plan/Subscription mínimo + límites básicos

- Dep: T-0303
- Resultado: plan asignable y consultable.

### T-0804 (BE) Enforcement de gating/límites (feature flags por plan)

- Dep: T-0803, T-0703
- Resultado: operaciones bloqueadas si plan no permite.

### T-0805 (FE) UI Suscripción (vista plan + toggles manuales MVP)

- Dep: T-0803
- Resultado: admin ve estado del plan.

---

## EPIC 9 — Auditoría (BE/FE)

### T-0901 (BE) Modelo AuditLog + helper `audit()`

- Dep: T-0303
- Resultado: persistencia de eventos.

### T-0902 (BE) Integrar auditoría en acciones platform críticas

- Dep: T-0901, EPIC 6–8
- Resultado: cambios registrados.

### T-0903 (BE) Integrar auditoría en Projects (ticket state/assign)

- Dep: EPIC 11
- Resultado: historial confiable.

### T-0904 (FE) UI Audit log (tabla + filtros)

- Dep: T-0901
- Resultado: vista usable.

---

## EPIC 10 — Worker (BE/INFRA)

### T-1001 (INFRA) Crear `apps/worker` con BullMQ + Redis

- Dep: T-0201
- Resultado: worker arranca.

### T-1002 (BE) Definir job “notifyTicketAssigned”

- Dep: EPIC 11
- Resultado: job encolable.

### T-1003 (BE) Encolar job al asignar ticket

- Dep: T-1002
- Resultado: integración API→worker.

### T-1004 (BE) Processor del job + logging + retry

- Dep: T-1002
- Resultado: job procesado.

---

## EPIC 11 — Módulo Projects (BE/FE)

### T-1101 (BE) Modelos Project/Ticket/Comment (tenant_id)

- Dep: T-0303, T-0403
- Resultado: migración + seed demo.

### T-1102 (BE) Procedures Projects CRUD (list/create/update/archive)

- Dep: T-1101, T-0703
- Resultado: RBAC aplicado.

### T-1103 (BE) Procedures Tickets CRUD + moveState + assign

- Dep: T-1101, T-0703
- Resultado: workflow mínimo.

### T-1104 (BE) Procedures Comments list/create

- Dep: T-1101, T-0703
- Resultado: comentarios.

### T-1105 (FE) UI Projects: lista + create/edit

- Dep: T-1102, T-0305
- Resultado: pantalla usable.

### T-1106 (FE) UI Kanban por proyecto (estados)

- Dep: T-1103
- Resultado: drag/drop opcional; mover estado mínimo por acción.

### T-1107 (FE) UI Ticket detail: editar, asignar, comentar

- Dep: T-1103, T-1104
- Resultado: flujo completo.

### T-1108 (BE) Auditoría Projects/Tickets

- Dep: T-0901, T-1102, T-1103
- Resultado: acciones registradas.

---

## EPIC 12 — Storage (Supabase) + adjuntos a tickets (BE/FE)

### T-1201 (BE) Integrar Supabase Storage client + config env

- Dep: T-0203
- Resultado: conexión a bucket.

### T-1202 (BE) Modelo File + TicketFile + procedures upload/link/list

- Dep: T-1101, T-1201
- Resultado: metadata y linking.

### T-1203 (FE) UI adjuntos en ticket: subir/ver/listar

- Dep: T-1202
- Resultado: archivos visibles.

### T-1204 (BE) Enforce autorización en descarga/urls

- Dep: T-1202, T-0703
- Resultado: aislamiento por tenant.

---

## EPIC 13 — Deploy + CI/CD + Smoke tests (INFRA/BE/FE)

### T-1301 (INFRA) Definir targets deploy (web/api/worker) + entornos

- Dep: EPIC 1–3
- Resultado: staging/prod plan.

### T-1302 (INFRA) Configurar CI: lint/type/test/build

- Dep: T-0103
- Resultado: pipeline pasa.

### T-1303 (INFRA) Añadir paso de migración DB en deploy

- Dep: T-0303
- Resultado: migraciones automatizadas.

### T-1304 (INFRA) Deploy staging

- Dep: EPIC 4–12
- Resultado: staging operativo.

### T-1305 (INFRA) Smoke test staging (login + list projects)

- Dep: T-1304
- Resultado: test verde.

### T-1306 (INFRA) Deploy production + smoke test

- Dep: T-1305
- Resultado: prod operativo.

---

## EPIC 14 — Documentación final MVP (DOC/PROD)

### T-1401 (DOC) Actualizar spec/plan y notas de release

- Dep: MVP
- Resultado: docs al día.

### T-1402 (DOC) Guía “crear nuevo módulo”

- Dep: EPIC 11
- Resultado: plantilla interna.

---

## Discovered During Work — 2025-12-12

### DW-0001 (DOC) Analizar base de código actual

- Dep: —
- Resultado: resumen de arquitectura, dependencias y riesgos actuales.
