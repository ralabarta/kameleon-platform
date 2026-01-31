# Agents.md (Frontend) – Kameleon Suite

Este documento guía a personas (y agentes) que trabajan en **apps/web**.  
Objetivo: construir una suite modular tipo Odoo con UX consistente, segura y rápida.

## 1) Contexto rápido

- Frontend: Next.js (App Router) + TypeScript.
- API interna: tRPC.
- UI: Tailwind + shadcn/ui (componentes copiados al repo).
- Multi-tenant: UI siempre opera dentro de un tenant seleccionado/resuelto.
- RBAC: UI respeta permisos (oculta acciones), pero **la seguridad real vive en el backend**.

## 2) Reglas de oro (NO romper)

1. **Siempre tenant-aware**: navegación, queries y acciones dependen del tenant actual.
2. **No confiar en la UI para seguridad**: el backend decide.
3. **Consistencia UI**: reutiliza patrones (tables/forms/dialogs) antes de inventar uno nuevo.
4. **Módulos habilitables**: si un módulo no está habilitado, no aparece en el menú y sus rutas muestran “Module disabled”.
5. **Estados UX obligatorios**: loading / empty / error en cada vista.

## 3) Estructura recomendada

- `app/`
  - `(auth)/` (login, etc.)
  - `(dashboard)/` (shell tenant-aware + módulos)
  - `(settings)/` (usuarios/roles/suscripción/módulos/auditoría)
- `components/`
  - `ui/` (shadcn)
  - `features/<moduleKey>/` (componentes del módulo)
- `lib/`
  - `trpc/` (client, providers)
  - `auth/` (helpers sesión)
  - `tenancy/` (tenant selector, resolver)
  - `rbac/` (helpers de permisos para UI)

## 4) Tenant UX (obligatorio)

- Selector de tenant visible en el shell.
- Persistencia de tenant (cookie/local storage según estrategia).
- Cambio de tenant:
  - invalida caches de data
  - redirige a rutas válidas del nuevo tenant
- Links internos deben respetar la convención del tenant (subdominio o ruta).

## 5) Data fetching y estado

- Para datos server: usa el cliente tRPC.
- Evita duplicar “server state” en Zustand (úsalo solo para estado UI local).
- Invalidation: al mutar, invalida queries relevantes del tenant.

## 6) RBAC en UI

- Helpers:
  - `can(permission)` para habilitar/bloquear botones
  - `RequirePermission` para proteger secciones sensibles
- UI:
  - oculta acciones sin permiso
  - si el usuario entra por URL directa, mostrar “No tienes permisos”
- Nunca asumir permisos por rol hardcodeado.

## 7) Módulos y navegación

- Menú generado por:
  - `TenantModules` habilitados (backend)
  - manifest local del módulo (rutas/labels/icon)
- Cada módulo debe tener:
  - home page
  - al menos una vista lista (table)
  - una acción (create/edit) para MVP

## 8) Patrones UI obligatorios

- Tables: DataTable estándar con row actions + permisos.
- Forms: validación alineada con backend (Zod compartido si aplica).
- Dialog/Sheet: creación/edición rápida.
- Toasts: feedback consistente.

## 9) Accesibilidad y calidad

- Mantener accesibilidad (Radix/shadcn).
- Teclado: navegación básica en diálogos/tablas.
- Planear i18n si aplica (no mezclar strings en lógica).

## 10) Checklist de PR (frontend)

- [ ] Tenant-aware (links, queries, navegación)
- [ ] Estados loading/empty/error
- [ ] Permisos aplicados en UI (sin confiar en ello para seguridad)
- [ ] Reutilización de componentes (no duplicar tablas/forms)
- [ ] Story de QA clara / tests mínimos si aplica
- [ ] Documentación breve de la pantalla/módulo
