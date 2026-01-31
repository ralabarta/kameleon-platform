# Platform Core - Checklists

Este directorio contiene las checklists de validación para la feature Platform Core. Cada checklist cubre un aspecto específico del desarrollo y debe ser revisada en el momento apropiado del ciclo de vida del proyecto.

## Checklists Disponibles

### 1. [Requirements](./requirements.md) - Especificación ✅

**Cuándo usar**: Antes de comenzar la implementación
**Propósito**: Validar que la especificación está completa, clara y lista para planificación
**Estado**: PASSED - Spec ready for `/speckit.plan`

**Cubre**:

- Calidad del contenido (sin detalles de implementación)
- Completitud de requisitos (testables, sin ambigüedades)
- Criterios de éxito medibles
- Escenarios de aceptación definidos

### 2. [UI/UX](./ui-ux.md) - Experiencia de Usuario

**Cuándo usar**: Durante diseño UI y durante implementación frontend
**Propósito**: Garantizar interfaz intuitiva, accesible y consistente
**Estado**: Pendiente (80 items)

**Cubre**:

- Autenticación y gestión de sesión
- Selección de tenant y contexto
- Gestión de miembros y roles
- RBAC y permisos en UI
- Habilitación de módulos
- Registro de auditoría
- Responsive y accesibilidad
- Estados de carga y errores
- Consistencia y patrones de diseño

### 3. [Security](./security.md) - Seguridad 🔴

**Cuándo usar**: Durante toda la implementación (revisión continua)
**Propósito**: Prevenir vulnerabilidades y garantizar aislamiento multi-tenant
**Estado**: CRITICAL - 108 items, riesgo ALTO

**Cubre**:

- Aislamiento multi-tenant (CRÍTICO)
- Autenticación y sesiones
- Autorización y control de acceso
- Validación de entrada y prevención de inyecciones
- Seguridad de invitaciones y email
- Auditoría y logging seguro
- Gestión de secretos
- Rate limiting y prevención de DoS
- Privacidad de datos y cumplimiento
- Seguridad de dependencias e infraestructura
- Seguridad de suscripciones y módulos

### 4. [Architecture](./architecture.md) - Arquitectura

**Cuándo usar**: Durante planificación técnica y diseño de implementación
**Propósito**: Validar decisiones arquitectónicas y patrones de diseño
**Estado**: Pendiente (140 items)

**Cubre**:

- Cumplimiento con la constitución
- Estructura del monorepo
- Diseño del esquema de base de datos
- Contexto y resolución de tenant
- Arquitectura de autenticación
- Arquitectura de autorización (RBAC)
- Sistema de módulos
- Sistema de auditoría
- Diseño de API (tRPC)
- Arquitectura de worker y jobs
- Arquitectura de suscripciones y planes
- Manejo de errores y logging
- Rendimiento y escalabilidad
- Estrategia de testing
- Deployment e infraestructura

### 5. [Integration](./integration.md) - Integración

**Cuándo usar**: Durante implementación y testing de integración
**Propósito**: Validar puntos de integración entre componentes y servicios
**Estado**: Pendiente (120 items)

**Cubre**:

- Frontend ↔ Backend (tRPC)
- Backend ↔ Database (Prisma)
- Backend ↔ Redis (BullMQ)
- Worker ↔ API
- Servicio de email
- Supabase Storage
- Proveedor de autenticación
- Integración de módulos
- Monitoreo y observabilidad
- CI/CD
- Servicios de terceros
- Migración e importación de datos
- Cross-domain y CORS
- Entornos de testing

## Workflow Recomendado

```mermaid
graph TD
    A[Spec Ready] --> B[Requirements ✓]
    B --> C[Architecture Design]
    C --> D[Security Review]
    D --> E[Implementation Starts]
    E --> F[UI/UX Checks]
    E --> G[Integration Tests]
    E --> H[Security Continuous]
    F --> I[Pre-Deploy]
    G --> I
    H --> I
    I --> J[All Checklists Complete]
    J --> K[Production Ready]
```

### Fase 1: Pre-Implementación

1. ✅ **Requirements** - Validar spec antes de planificar
2. 🔄 **Architecture** - Diseñar solución técnica
3. 🔄 **Security** - Identificar riesgos y controles

### Fase 2: Durante Implementación

- 🔄 **UI/UX** - Revisar cada pantalla desarrollada
- 🔄 **Security** - Validación continua (gates críticos)
- 🔄 **Integration** - Probar cada punto de integración
- 🔄 **Architecture** - Verificar cumplimiento de decisiones

### Fase 3: Pre-Despliegue

- 🔄 **Security** - Auditoría completa (todas las secciones críticas)
- 🔄 **Integration** - Testing end-to-end
- 🔄 **UI/UX** - Pruebas de usabilidad
- 🔄 **Architecture** - Revisión de performance y escalabilidad

## Security Gates (CRÍTICOS - BLOQUEANTES)

Los siguientes items de seguridad **BLOQUEAN** el despliegue a producción:

1. ✅ Tests de aislamiento multi-tenant pasan al 100%
2. ✅ Autenticación endurecida completamente
3. ✅ Enforcement de autorización validado
4. ✅ Validación de entrada comprehensiva
5. ✅ Gestión de secretos segura

**Si alguno falla → NO DEPLOYAR**

## Uso de Checklists

### Marcar Items Completados

```markdown
- [x] Item completado
- [ ] Item pendiente
```

### Actualizar Estado

Cada checklist tiene una sección de **Status** al final. Actualizar:

- **Overall Progress**: X/Y items complete
- **Risk Level**: 🔴 HIGH / 🟡 MEDIUM / 🟢 LOW
- **Notes**: Comentarios relevantes

### Documentar Problemas

Si un item no puede completarse o tiene problemas:

```markdown
- [ ] Item problemático
  - **Issue**: Descripción del problema
  - **Impact**: Qué funcionalidad afecta
  - **Workaround**: Solución temporal (si existe)
  - **Resolution**: Plan para resolver
```

## Prioridades

### Must Have (MVP Blocker)

- Security: Multi-tenant isolation, Authentication, Authorization
- Architecture: Database schema, Tenant context, RBAC
- Integration: Frontend ↔ Backend, Database, Email

### Should Have (High Priority)

- UI/UX: Authentication flows, Member management, RBAC UI
- Security: Rate limiting, Audit logs, Input validation
- Integration: Worker, Storage, Monitoring

### Nice to Have (Post-MVP)

- UI/UX: Advanced filtering, Export features
- Security: Penetration testing, SOC 2 prep
- Integration: Analytics, Feature flags

## Responsabilidades

- **Backend Team**: Architecture, Security (backend), Integration (API/DB/Worker)
- **Frontend Team**: UI/UX, Security (frontend), Integration (tRPC)
- **DevOps**: Architecture (infra), Security (infra), Integration (CI/CD, monitoring)
- **Product**: Requirements, UI/UX (validation), Security (policy)

## Referencias

- [Constitution](../../../.specify/memory/constitution.md) - Principios del proyecto
- [Spec](../spec.md) - Especificación de Platform Core
- [Backend Guidelines](../../../docs/Agents-BE.md)
- [Frontend Guidelines](../../../docs/Agents-FE.md)

## Notas Importantes

⚠️ **Security no es opcional** - Los security gates bloquean producción
⚠️ **Architecture decisions** - Documentar como ADRs en `docs/adr/`
⚠️ **UI/UX** - Usability testing recomendado antes de declarar completo
⚠️ **Integration** - Contract tests para puntos críticos
⚠️ **Continuous validation** - No esperar al final para revisar checklists

---

**Última actualización**: 2025-12-12
**Versión**: 1.0.0
**Mantenido por**: Platform Core Team
