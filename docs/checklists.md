# checklists.md — Verificación de cumplimiento (MVP)

Usa este documento para confirmar “a cabalidad” que el MVP cumple `spec.md`.  
Cada checklist se marca **solo si** se evidencia (demo, test, captura, log, PR link).

---

## 1) Checklist global MVP Done

- [ ] Login/logout funciona en web.
- [ ] Tenant se resuelve (subdominio y/o header interno).
- [ ] Usuario puede cambiar de tenant (si pertenece a varios).
- [ ] Aislamiento multi-tenant verificado (no se ven datos cruzados).
- [ ] RBAC aplicado: acciones sin permiso fallan en backend (FORBIDDEN).
- [ ] UI oculta acciones sin permiso (sin confiar en ello para seguridad).
- [ ] TenantModules habilita/deshabilita módulos y menú se ajusta.
- [ ] Suscripción/plan aplica gating y límite básico.
- [ ] Auditoría registra acciones críticas (platform + projects).
- [ ] Worker procesa al menos 1 job real end-to-end.
- [ ] Adjuntos funcionan (upload + link + listar + acceso controlado).
- [ ] Staging desplegado y smoke test pasa.
- [ ] Production desplegado y smoke test pasa.
- [ ] Logs incluyen requestId + tenantId (+ userId cuando aplica).

---

## 2) Control Plane (Platform Core)

### 2.1 Tenancy

- [ ] Requests sin tenant resoluble no tocan DB.
- [ ] `tenant_id` en todas las tablas de negocio.
- [ ] Queries aplican filtro por tenant por defecto.
- [ ] Create/Update no aceptan `tenant_id` del cliente como fuente de verdad.
- [ ] Índices mínimos por `(tenant_id, created_at)` en tablas principales.

### 2.2 AuthN

- [ ] Sesión disponible en API (`ctx.user`) y en Web (usuario actual).
- [ ] Rutas/procedures protegidos bloquean sin sesión (UNAUTHORIZED).
- [ ] Flujo de invitación: admin invita y usuario acepta.

### 2.3 Memberships

- [ ] Listar miembros del tenant.
- [ ] Invitar usuario por email.
- [ ] Cambiar rol de membership.
- [ ] Suspender membership (si se implementa en MVP).

### 2.4 RBAC

- [ ] Catálogo de permisos central definido y versionado.
- [ ] Roles por tenant (Admin/Manager/Member) seeded.
- [ ] Enforcement estándar (wrapper/guard) usado en todo el backend.
- [ ] Scopes `own/all` implementados al menos para tickets.

### 2.5 TenantModules + Subscriptions

- [ ] Activar/desactivar módulo persiste y se refleja en UI.
- [ ] Módulo deshabilitado muestra pantalla “Module disabled”.
- [ ] Plan/Subscription visible y consultable.
- [ ] Límite básico bloquea creación cuando excede (con mensaje claro).

### 2.6 Auditoría (Platform)

- [ ] Cambios de roles/permisos se auditan.
- [ ] Cambios en módulos habilitados se auditan.
- [ ] Invitaciones/aceptaciones se auditan.
- [ ] UI Audit log muestra registros del tenant y permite filtrar.

---

## 3) Projects (módulo)

### 3.1 Funcionalidad

- [ ] Crear proyecto.
- [ ] Listar proyectos (paginado o preparado).
- [ ] Editar/archivar proyecto.
- [ ] Crear ticket dentro de un proyecto.
- [ ] Listar tickets por proyecto.
- [ ] Mover ticket entre estados (Backlog/In Progress/Done).
- [ ] Asignar ticket a un usuario del tenant.
- [ ] Agregar comentario y listar comentarios.

### 3.2 RBAC Projects

- [ ] Sin `projects.project.write` no se puede crear/editar proyecto.
- [ ] Sin `projects.ticket.write` no se puede crear/editar ticket.
- [ ] Sin `projects.ticket.assign` no se puede asignar.
- [ ] Sin `projects.ticket.move_state` no se puede cambiar estado.
- [ ] Scopes: `own` limita lectura/escritura a tickets propios (si aplica).

### 3.3 Auditoría Projects

- [ ] Crear/editar proyecto audita.
- [ ] Crear/editar ticket audita.
- [ ] Cambiar estado audita con before/after.
- [ ] Asignar audita con before/after.

---

## 4) Worker

- [ ] Worker arranca independientemente del API.
- [ ] API encola job al asignar ticket (o evento equivalente).
- [ ] Job se procesa con retry/backoff.
- [ ] Job registra logs con tenantId cuando corresponde.
- [ ] Fallos se observan (log/monitor básico).

---

## 5) Storage (Supabase)

- [ ] Bucket configurado por entorno.
- [ ] Upload guarda metadata en DB (tenant_id incluido).
- [ ] Archivo puede asociarse a ticket.
- [ ] Lista de adjuntos por ticket funciona.
- [ ] Descarga/URL requiere autorización y bloquea cross-tenant.

---

## 6) Deploy / Operación

### 6.1 CI/CD

- [ ] Pipeline corre lint + typecheck + tests.
- [ ] Build web/api/worker.
- [ ] Migraciones se ejecutan de forma controlada en deploy.
- [ ] Deploy staging automático.
- [ ] Deploy prod con promoción (manual o automática con gates).

### 6.2 Smoke tests

- [ ] Login en staging.
- [ ] Listar proyectos en staging.
- [ ] Login en prod.
- [ ] Listar proyectos en prod.

### 6.3 Observabilidad

- [ ] Logs centralizados o accesibles.
- [ ] `requestId` presente en logs del API.
- [ ] Alertas básicas (5xx y jobs fallidos) configuradas o planificadas.

---

## 7) Checklist de documentación

- [ ] `docs/constitution.md` actualizado.
- [ ] `apps/api/Agents.md` actualizado.
- [ ] `apps/web/Agents.md` actualizado.
- [ ] `spec.md`, `plan.md`, `tasks.md`, `checklists.md` en repo.
- [ ] Guía breve “cómo crear un módulo nuevo”.
