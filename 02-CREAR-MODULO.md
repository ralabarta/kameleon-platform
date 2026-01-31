# Procedimiento 2: Crear un Módulo Reutilizable

## Información del Procedimiento

| Campo | Valor |
|-------|-------|
| **Versión** | 1.0 |
| **Última actualización** | Diciembre 2024 |
| **Tiempo estimado** | 2-4 días (módulo completo) |
| **Responsable** | Developer asignado |
| **Prerequisitos** | Repositorio configurado (Procedimiento 1) |

---

## Índice

1. [Análisis Previo](#1-análisis-previo)
2. [Estructura del Módulo](#2-estructura-del-módulo)
3. [Crear Paquete de Tipos](#3-crear-paquete-de-tipos)
4. [Crear Paquete API](#4-crear-paquete-api)
5. [Crear Paquete Client](#5-crear-paquete-client)
6. [Crear Paquete UI](#6-crear-paquete-ui)
7. [Testing](#7-testing)
8. [Documentación](#8-documentación)
9. [Checklist de Publicación](#9-checklist-de-publicación)

---

## 1. Análisis Previo

Antes de crear cualquier módulo, responder estas preguntas:

### 1.1 Checklist de Viabilidad

| Pregunta | Respuesta Requerida |
|----------|---------------------|
| ¿El módulo se usará en 2+ aplicaciones? | Sí → Continuar |
| ¿Tiene lógica de dominio propia? | Sí → Módulo Full / No → Evaluar si es solo UI |
| ¿Requiere persistencia en BD? | Sí → Definir entidades / No → Puede ser stateless |
| ¿Tiene UI específica? | Sí → Incluir paquete UI / No → Solo api + client |
| ¿De qué módulos depende? | Listar (ver jerarquía abajo) |

### 1.2 Jerarquía de Dependencias

Los módulos deben respetar esta jerarquía. Un módulo solo puede depender de niveles inferiores:

```
┌─────────────────────────────────────────────────────────────┐
│ NIVEL 3: Módulos de Negocio                                 │
│ tasks, projects, contacts, deals, invoices                  │
│ Pueden depender de: Nivel 0, 1, 2                           │
├─────────────────────────────────────────────────────────────┤
│ NIVEL 2: Módulos de Soporte                                 │
│ files, notifications, comments, tags                        │
│ Pueden depender de: Nivel 0, 1                              │
├─────────────────────────────────────────────────────────────┤
│ NIVEL 1: Módulos de Infraestructura                         │
│ auth, config, feature-flags, audit, logs                    │
│ Pueden depender de: Nivel 0                                 │
├─────────────────────────────────────────────────────────────┤
│ NIVEL 0: Paquetes Base (sin dependencias internas)          │
│ @org/types, @org/api-utils, @org/api-client, @org/ui-core   │
└─────────────────────────────────────────────────────────────┘
```

### 1.3 Determinar Tipo de Módulo

**Módulo Full** (4 paquetes: types + api + client + ui):
- Tiene entidades de dominio
- Tiene reglas de negocio
- Tiene componentes UI específicos
- Ejemplos: tasks, projects, contacts, deals

**Módulo Slim** (2-3 paquetes: types + api + client):
- Tiene lógica pero UI genérica
- Usa componentes de @org/ui-core
- Ejemplos: logs, audit, config, feature-flags

**Módulo UI-Only** (2 paquetes: types + ui):
- Sin backend propio
- Componentes visuales reutilizables
- Ejemplos: charts, wizards, dashboards

### 1.4 Nombrar el Módulo

Convenciones:
- Nombre en inglés, singular si es entidad (`task`, no `tasks`)
- Kebab-case para nombres compuestos (`feature-flags`)
- Prefijo `@org/` para todos los paquetes

```
@org/{modulo}-types   → Tipos e interfaces
@org/{modulo}-api     → Backend (Express)
@org/{modulo}-client  → Cliente HTTP + React Query
@org/{modulo}-ui      → Componentes React
```

---

## 2. Estructura del Módulo

### 2.1 Crear Directorios

Para un módulo llamado `tasks`:

```bash
MODULE_NAME="tasks"

# Crear estructura
mkdir -p packages/${MODULE_NAME}/{types,api,client,ui}/src

# Verificar
tree packages/${MODULE_NAME}
```

Resultado:
```
packages/tasks/
├── types/
│   └── src/
├── api/
│   └── src/
├── client/
│   └── src/
└── ui/
    └── src/
```

### 2.2 Orden de Desarrollo

**IMPORTANTE:** Seguir este orden estricto:

```
1. types   → Define el contrato (interfaces, DTOs, schemas)
2. api     → Implementa el backend (depende de types)
3. client  → Implementa el cliente (depende de types, NO de api)
4. ui      → Implementa componentes (depende de types y client)
```

Este orden garantiza:
- El contrato se define una sola vez
- No hay dependencias circulares
- API y Client evolucionan independientemente

---

## 3. Crear Paquete de Tipos

El paquete de tipos es el **contrato** del módulo. Define qué datos existen y cómo se estructuran.

### 3.1 package.json

```bash
MODULE_NAME="tasks"

cat > packages/${MODULE_NAME}/types/package.json << EOF
{
  "name": "@org/${MODULE_NAME}-types",
  "version": "0.0.1",
  "description": "Type definitions for ${MODULE_NAME} module",
  "main": "./dist/index.js",
  "module": "./dist/index.mjs",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "import": "./dist/index.mjs",
      "require": "./dist/index.js",
      "types": "./dist/index.d.ts"
    }
  },
  "files": ["dist"],
  "scripts": {
    "build": "tsup src/index.ts --format cjs,esm --dts --clean",
    "dev": "tsup src/index.ts --format cjs,esm --dts --watch",
    "lint": "eslint src/",
    "typecheck": "tsc --noEmit",
    "clean": "rm -rf dist .turbo"
  },
  "dependencies": {
    "@org/types": "workspace:*",
    "zod": "^3.22.4"
  },
  "devDependencies": {
    "tsup": "^8.0.1",
    "typescript": "^5.3.3"
  },
  "publishConfig": {
    "access": "restricted"
  }
}
EOF
```

### 3.2 tsconfig.json

```bash
cat > packages/${MODULE_NAME}/types/tsconfig.json << 'EOF'
{
  "extends": "../../../tsconfig.lib.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src/**/*"]
}
EOF
```

### 3.3 Estructura de Archivos

```bash
# Crear archivos
touch packages/${MODULE_NAME}/types/src/{index,entities,dto,schemas,enums,filters}.ts
```

Estructura final:
```
types/src/
├── index.ts      # Re-exporta todo
├── entities.ts   # Interfaces de entidades de dominio
├── dto.ts        # Data Transfer Objects (create, update)
├── schemas.ts    # Schemas Zod para validación
├── enums.ts      # Enums y constantes
└── filters.ts    # Interfaces para filtros y queries
```

### 3.4 Implementar Entidades (entities.ts)

```typescript
// packages/tasks/types/src/entities.ts

import type { UserId, Timestamps, Auditable } from '@org/types';

/**
 * Estados posibles de una tarea.
 */
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';

/**
 * Niveles de prioridad.
 */
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

/**
 * Entidad Task completa (como viene de la BD).
 */
export interface Task extends Auditable {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: Date | string | null;
  completedAt: Date | string | null;
  assigneeId: UserId | null;
  createdById: UserId;
  tags: string[];
}

/**
 * Task con relaciones expandidas (para respuestas API).
 */
export interface TaskWithRelations extends Task {
  assignee?: {
    id: UserId;
    name: string;
    avatarUrl?: string;
  } | null;
  createdBy: {
    id: UserId;
    name: string;
  };
}

/**
 * Resumen de Task (para listas).
 */
export interface TaskSummary {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: Date | string | null;
  assigneeId: UserId | null;
}
```

### 3.5 Implementar Enums (enums.ts)

```typescript
// packages/tasks/types/src/enums.ts

/**
 * Valores permitidos para TaskStatus.
 * Usar para selects, validaciones, etc.
 */
export const TASK_STATUSES = ['pending', 'in_progress', 'completed', 'cancelled'] as const;

/**
 * Valores permitidos para TaskPriority.
 */
export const TASK_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;

/**
 * Mapeo de status a labels (para UI).
 * Las apps pueden sobrescribir esto con i18n.
 */
export const TASK_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

/**
 * Mapeo de priority a labels.
 */
export const TASK_PRIORITY_LABELS: Record<string, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

/**
 * Colores sugeridos por status (las apps deciden si usarlos).
 */
export const TASK_STATUS_COLORS: Record<string, string> = {
  pending: 'gray',
  in_progress: 'blue',
  completed: 'green',
  cancelled: 'red',
};

/**
 * Colores sugeridos por priority.
 */
export const TASK_PRIORITY_COLORS: Record<string, string> = {
  low: 'gray',
  medium: 'yellow',
  high: 'orange',
  urgent: 'red',
};
```

### 3.6 Implementar DTOs (dto.ts)

```typescript
// packages/tasks/types/src/dto.ts

import type { TaskStatus, TaskPriority } from './entities';

/**
 * DTO para crear una tarea.
 * No incluye: id, timestamps, createdById (se asignan en el server).
 */
export interface CreateTaskDto {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
  assigneeId?: string | null;
  tags?: string[];
}

/**
 * DTO para actualizar una tarea.
 * Todos los campos son opcionales.
 */
export interface UpdateTaskDto {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
  assigneeId?: string | null;
  tags?: string[];
}

/**
 * DTO para marcar como completada.
 */
export interface CompleteTaskDto {
  completedAt?: string;
}

/**
 * DTO para reasignar.
 */
export interface ReassignTaskDto {
  assigneeId: string | null;
}
```

### 3.7 Implementar Filtros (filters.ts)

```typescript
// packages/tasks/types/src/filters.ts

import type { BaseFilters } from '@org/types';
import type { TaskStatus, TaskPriority } from './entities';

/**
 * Filtros para listar tareas.
 */
export interface TaskFilters extends BaseFilters {
  status?: TaskStatus | TaskStatus[];
  priority?: TaskPriority | TaskPriority[];
  assigneeId?: string | null;
  createdById?: string;
  dueBefore?: string;
  dueAfter?: string;
  isOverdue?: boolean;
  tags?: string[];
}

/**
 * Campos por los que se puede ordenar.
 */
export type TaskSortField = 
  | 'title'
  | 'status'
  | 'priority'
  | 'dueDate'
  | 'createdAt'
  | 'updatedAt';
```

### 3.8 Implementar Schemas Zod (schemas.ts)

```typescript
// packages/tasks/types/src/schemas.ts

import { z } from 'zod';
import { TASK_STATUSES, TASK_PRIORITIES } from './enums';

// === Schemas Base ===

export const taskStatusSchema = z.enum(TASK_STATUSES);
export const taskPrioritySchema = z.enum(TASK_PRIORITIES);

// === Schema de Entidad ===

export const taskSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(200),
  description: z.string().max(5000).nullable(),
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  dueDate: z.string().datetime().nullable(),
  completedAt: z.string().datetime().nullable(),
  assigneeId: z.string().uuid().nullable(),
  createdById: z.string().uuid(),
  tags: z.array(z.string().max(50)).max(10),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

// === Schemas de DTOs ===

export const createTaskDtoSchema = z.object({
  title: z
    .string()
    .min(1, 'Title is required')
    .max(200, 'Title must be 200 characters or less'),
  description: z
    .string()
    .max(5000, 'Description must be 5000 characters or less')
    .nullable()
    .optional(),
  status: taskStatusSchema.optional().default('pending'),
  priority: taskPrioritySchema.optional().default('medium'),
  dueDate: z
    .string()
    .datetime('Invalid date format')
    .nullable()
    .optional(),
  assigneeId: z
    .string()
    .uuid('Invalid assignee ID')
    .nullable()
    .optional(),
  tags: z
    .array(z.string().max(50))
    .max(10, 'Maximum 10 tags allowed')
    .optional()
    .default([]),
});

export const updateTaskDtoSchema = z.object({
  title: z
    .string()
    .min(1, 'Title cannot be empty')
    .max(200, 'Title must be 200 characters or less')
    .optional(),
  description: z
    .string()
    .max(5000)
    .nullable()
    .optional(),
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  dueDate: z.string().datetime().nullable().optional(),
  assigneeId: z.string().uuid().nullable().optional(),
  tags: z.array(z.string().max(50)).max(10).optional(),
});

export const completeTaskDtoSchema = z.object({
  completedAt: z.string().datetime().optional(),
});

export const reassignTaskDtoSchema = z.object({
  assigneeId: z.string().uuid().nullable(),
});

// === Schemas de Filtros ===

export const taskFiltersSchema = z.object({
  // Paginación
  page: z.coerce.number().int().positive().optional().default(1),
  pageSize: z.coerce.number().int().positive().max(100).optional().default(20),
  
  // Ordenamiento
  sortBy: z
    .enum(['title', 'status', 'priority', 'dueDate', 'createdAt', 'updatedAt'])
    .optional()
    .default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  
  // Búsqueda
  search: z.string().max(100).optional(),
  
  // Filtros específicos
  status: z
    .union([taskStatusSchema, z.array(taskStatusSchema)])
    .optional(),
  priority: z
    .union([taskPrioritySchema, z.array(taskPrioritySchema)])
    .optional(),
  assigneeId: z.string().uuid().nullable().optional(),
  createdById: z.string().uuid().optional(),
  dueBefore: z.string().datetime().optional(),
  dueAfter: z.string().datetime().optional(),
  isOverdue: z.coerce.boolean().optional(),
  tags: z
    .union([z.string(), z.array(z.string())])
    .transform((val) => (Array.isArray(val) ? val : [val]))
    .optional(),
});

// === Schemas de Parámetros ===

export const taskIdParamSchema = z.object({
  id: z.string().uuid('Invalid task ID'),
});

// === Type exports desde Zod ===

export type TaskSchemaType = z.infer<typeof taskSchema>;
export type CreateTaskDtoSchemaType = z.infer<typeof createTaskDtoSchema>;
export type UpdateTaskDtoSchemaType = z.infer<typeof updateTaskDtoSchema>;
export type TaskFiltersSchemaType = z.infer<typeof taskFiltersSchema>;
```

### 3.9 Implementar Index (index.ts)

```typescript
// packages/tasks/types/src/index.ts

// Entidades
export type {
  Task,
  TaskWithRelations,
  TaskSummary,
  TaskStatus,
  TaskPriority,
} from './entities';

// DTOs
export type {
  CreateTaskDto,
  UpdateTaskDto,
  CompleteTaskDto,
  ReassignTaskDto,
} from './dto';

// Filtros
export type {
  TaskFilters,
  TaskSortField,
} from './filters';

// Enums y constantes
export {
  TASK_STATUSES,
  TASK_PRIORITIES,
  TASK_STATUS_LABELS,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_COLORS,
  TASK_PRIORITY_COLORS,
} from './enums';

// Schemas Zod
export {
  taskSchema,
  taskStatusSchema,
  taskPrioritySchema,
  createTaskDtoSchema,
  updateTaskDtoSchema,
  completeTaskDtoSchema,
  reassignTaskDtoSchema,
  taskFiltersSchema,
  taskIdParamSchema,
} from './schemas';

// Types inferidos de Zod (útiles para forms)
export type {
  TaskSchemaType,
  CreateTaskDtoSchemaType,
  UpdateTaskDtoSchemaType,
  TaskFiltersSchemaType,
} from './schemas';
```

### 3.10 Verificar Paquete Types

```bash
cd packages/${MODULE_NAME}/types
pnpm install
pnpm build
pnpm typecheck
```

**✅ Checkpoint:** Paquete types compilando sin errores.

---

## 4. Crear Paquete API

El paquete API contiene la lógica de backend: servicios, rutas, y definición de puertos (interfaces que las apps implementan).

### 4.1 package.json

```bash
MODULE_NAME="tasks"

cat > packages/${MODULE_NAME}/api/package.json << EOF
{
  "name": "@org/${MODULE_NAME}-api",
  "version": "0.0.1",
  "description": "Backend API for ${MODULE_NAME} module",
  "main": "./dist/index.js",
  "module": "./dist/index.mjs",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "import": "./dist/index.mjs",
      "require": "./dist/index.js",
      "types": "./dist/index.d.ts"
    }
  },
  "files": ["dist"],
  "scripts": {
    "build": "tsup src/index.ts --format cjs,esm --dts --clean",
    "dev": "tsup src/index.ts --format cjs,esm --dts --watch",
    "lint": "eslint src/",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "clean": "rm -rf dist .turbo"
  },
  "dependencies": {
    "@org/types": "workspace:*",
    "@org/${MODULE_NAME}-types": "workspace:*",
    "@org/api-utils": "workspace:*",
    "zod": "^3.22.4"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "express": "^4.18.2",
    "tsup": "^8.0.1",
    "typescript": "^5.3.3",
    "vitest": "^1.2.0"
  },
  "peerDependencies": {
    "express": "^4.18.0"
  },
  "publishConfig": {
    "access": "restricted"
  }
}
EOF
```

### 4.2 tsconfig.json

```bash
cat > packages/${MODULE_NAME}/api/tsconfig.json << 'EOF'
{
  "extends": "../../../tsconfig.node.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src",
    "module": "ESNext",
    "moduleResolution": "bundler"
  },
  "include": ["src/**/*"]
}
EOF
```

### 4.3 Estructura de Archivos

```bash
mkdir -p packages/${MODULE_NAME}/api/src/{ports,services,routes,errors}
touch packages/${MODULE_NAME}/api/src/index.ts
touch packages/${MODULE_NAME}/api/src/ports/{repository,external}.ts
touch packages/${MODULE_NAME}/api/src/services/${MODULE_NAME}.service.ts
touch packages/${MODULE_NAME}/api/src/routes/${MODULE_NAME}.routes.ts
touch packages/${MODULE_NAME}/api/src/errors/${MODULE_NAME}.errors.ts
```

Estructura final:
```
api/src/
├── index.ts                    # Exporta todo
├── ports/
│   ├── repository.ts           # Interface del repositorio
│   └── external.ts             # Interfaces de servicios externos
├── services/
│   └── tasks.service.ts        # Lógica de negocio
├── routes/
│   └── tasks.routes.ts         # Rutas Express
└── errors/
    └── tasks.errors.ts         # Errores de dominio específicos
```

### 4.4 Implementar Errores de Dominio (errors/tasks.errors.ts)

```typescript
// packages/tasks/api/src/errors/tasks.errors.ts

import { DomainError, NotFoundError } from '@org/api-utils';

/**
 * Task no encontrada.
 */
export class TaskNotFoundError extends NotFoundError {
  constructor(taskId: string) {
    super('Task', taskId);
  }
}

/**
 * La tarea ya está completada y no puede modificarse.
 */
export class TaskAlreadyCompletedError extends DomainError {
  constructor(taskId: string) {
    super(
      'TASK_ALREADY_COMPLETED',
      `Task '${taskId}' is already completed and cannot be modified`,
      400,
      { taskId }
    );
  }
}

/**
 * La tarea ya está cancelada.
 */
export class TaskAlreadyCancelledError extends DomainError {
  constructor(taskId: string) {
    super(
      'TASK_ALREADY_CANCELLED',
      `Task '${taskId}' is already cancelled`,
      400,
      { taskId }
    );
  }
}

/**
 * El assignee no existe o no tiene permisos.
 */
export class InvalidAssigneeError extends DomainError {
  constructor(assigneeId: string) {
    super(
      'INVALID_ASSIGNEE',
      `User '${assigneeId}' cannot be assigned to this task`,
      400,
      { assigneeId }
    );
  }
}

/**
 * Fecha de vencimiento inválida (en el pasado, etc.).
 */
export class InvalidDueDateError extends DomainError {
  constructor(reason: string) {
    super(
      'INVALID_DUE_DATE',
      `Invalid due date: ${reason}`,
      400
    );
  }
}
```

### 4.5 Implementar Puertos (ports/repository.ts)

```typescript
// packages/tasks/api/src/ports/repository.ts

import type { PaginatedResponse } from '@org/types';
import type {
  Task,
  TaskWithRelations,
  CreateTaskDto,
  UpdateTaskDto,
  TaskFilters,
} from '@org/tasks-types';

/**
 * Puerto del repositorio de Tasks.
 * Las aplicaciones deben implementar esta interfaz.
 */
export interface TaskRepository {
  /**
   * Busca una tarea por ID.
   * @returns Task si existe, null si no.
   */
  findById(id: string): Promise<Task | null>;

  /**
   * Busca una tarea por ID con relaciones.
   * @returns TaskWithRelations si existe, null si no.
   */
  findByIdWithRelations(id: string): Promise<TaskWithRelations | null>;

  /**
   * Lista tareas con filtros y paginación.
   */
  findAll(filters: TaskFilters): Promise<PaginatedResponse<Task>>;

  /**
   * Lista tareas con relaciones expandidas.
   */
  findAllWithRelations(filters: TaskFilters): Promise<PaginatedResponse<TaskWithRelations>>;

  /**
   * Crea una nueva tarea.
   */
  create(data: CreateTaskDto & { createdById: string }): Promise<Task>;

  /**
   * Actualiza una tarea existente.
   */
  update(id: string, data: UpdateTaskDto): Promise<Task>;

  /**
   * Elimina una tarea (soft delete o hard delete según implementación).
   */
  delete(id: string): Promise<void>;

  /**
   * Cuenta tareas que coinciden con los filtros.
   */
  count(filters: Omit<TaskFilters, 'page' | 'pageSize'>): Promise<number>;

  /**
   * Verifica si existe una tarea con el ID dado.
   */
  exists(id: string): Promise<boolean>;
}
```

### 4.6 Implementar Puertos Externos (ports/external.ts)

```typescript
// packages/tasks/api/src/ports/external.ts

/**
 * Puerto para verificar usuarios.
 * La app implementa esto según su sistema de auth.
 */
export interface UserDirectory {
  /**
   * Verifica si un usuario existe.
   */
  exists(userId: string): Promise<boolean>;

  /**
   * Verifica si un usuario puede ser asignado a tareas.
   * Puede incluir lógica adicional (permisos, estado activo, etc.).
   */
  canBeAssigned(userId: string): Promise<boolean>;
}

/**
 * Puerto para enviar notificaciones.
 * Opcional - la app puede no implementarlo.
 */
export interface NotificationService {
  /**
   * Notifica al usuario que fue asignado a una tarea.
   */
  notifyAssignment(params: {
    taskId: string;
    taskTitle: string;
    assigneeId: string;
    assignedById: string;
  }): Promise<void>;

  /**
   * Notifica que una tarea está por vencer.
   */
  notifyDueSoon(params: {
    taskId: string;
    taskTitle: string;
    assigneeId: string;
    dueDate: Date;
  }): Promise<void>;
}

/**
 * Configuración del módulo Tasks.
 */
export interface TasksModuleConfig {
  /**
   * Si true, valida que el assignee exista antes de asignar.
   * @default true
   */
  validateAssignee?: boolean;

  /**
   * Si true, permite asignar tareas a usuarios inactivos.
   * @default false
   */
  allowInactiveAssignees?: boolean;

  /**
   * Si true, permite fechas de vencimiento en el pasado.
   * @default false
   */
  allowPastDueDates?: boolean;

  /**
   * Máximo de tareas que un usuario puede tener asignadas.
   * undefined = sin límite.
   */
  maxTasksPerAssignee?: number;
}
```

### 4.7 Implementar Servicio (services/tasks.service.ts)

```typescript
// packages/tasks/api/src/services/tasks.service.ts

import type { PaginatedResponse } from '@org/types';
import type {
  Task,
  TaskWithRelations,
  CreateTaskDto,
  UpdateTaskDto,
  TaskFilters,
} from '@org/tasks-types';
import type { TaskRepository } from '../ports/repository';
import type { UserDirectory, NotificationService, TasksModuleConfig } from '../ports/external';
import {
  TaskNotFoundError,
  TaskAlreadyCompletedError,
  TaskAlreadyCancelledError,
  InvalidAssigneeError,
  InvalidDueDateError,
} from '../errors/tasks.errors';

export interface TasksServiceDependencies {
  repository: TaskRepository;
  userDirectory?: UserDirectory;
  notificationService?: NotificationService;
  config?: TasksModuleConfig;
}

export class TasksService {
  private readonly repository: TaskRepository;
  private readonly userDirectory?: UserDirectory;
  private readonly notificationService?: NotificationService;
  private readonly config: Required<TasksModuleConfig>;

  constructor(deps: TasksServiceDependencies) {
    this.repository = deps.repository;
    this.userDirectory = deps.userDirectory;
    this.notificationService = deps.notificationService;
    this.config = {
      validateAssignee: deps.config?.validateAssignee ?? true,
      allowInactiveAssignees: deps.config?.allowInactiveAssignees ?? false,
      allowPastDueDates: deps.config?.allowPastDueDates ?? false,
      maxTasksPerAssignee: deps.config?.maxTasksPerAssignee ?? undefined,
    } as Required<TasksModuleConfig>;
  }

  // === Queries ===

  async findById(id: string): Promise<Task> {
    const task = await this.repository.findById(id);
    if (!task) {
      throw new TaskNotFoundError(id);
    }
    return task;
  }

  async findByIdWithRelations(id: string): Promise<TaskWithRelations> {
    const task = await this.repository.findByIdWithRelations(id);
    if (!task) {
      throw new TaskNotFoundError(id);
    }
    return task;
  }

  async findAll(filters: TaskFilters): Promise<PaginatedResponse<Task>> {
    return this.repository.findAll(filters);
  }

  async findAllWithRelations(filters: TaskFilters): Promise<PaginatedResponse<TaskWithRelations>> {
    return this.repository.findAllWithRelations(filters);
  }

  // === Commands ===

  async create(data: CreateTaskDto, createdById: string): Promise<Task> {
    // Validar assignee si está presente
    if (data.assigneeId) {
      await this.validateAssignee(data.assigneeId);
    }

    // Validar fecha de vencimiento
    if (data.dueDate) {
      this.validateDueDate(data.dueDate);
    }

    const task = await this.repository.create({
      ...data,
      createdById,
    });

    // Notificar si hay assignee
    if (task.assigneeId && this.notificationService) {
      await this.notificationService.notifyAssignment({
        taskId: task.id,
        taskTitle: task.title,
        assigneeId: task.assigneeId,
        assignedById: createdById,
      }).catch(() => {
        // Log pero no fallar si la notificación falla
      });
    }

    return task;
  }

  async update(id: string, data: UpdateTaskDto, updatedById: string): Promise<Task> {
    const existing = await this.findById(id);

    // No permitir modificar tareas completadas (excepto reabrir)
    if (existing.status === 'completed' && data.status !== 'pending') {
      throw new TaskAlreadyCompletedError(id);
    }

    // No permitir modificar tareas canceladas
    if (existing.status === 'cancelled') {
      throw new TaskAlreadyCancelledError(id);
    }

    // Validar nuevo assignee si cambia
    if (data.assigneeId !== undefined && data.assigneeId !== existing.assigneeId) {
      if (data.assigneeId) {
        await this.validateAssignee(data.assigneeId);
      }
    }

    // Validar nueva fecha de vencimiento
    if (data.dueDate !== undefined && data.dueDate !== existing.dueDate) {
      if (data.dueDate) {
        this.validateDueDate(data.dueDate);
      }
    }

    const updated = await this.repository.update(id, data);

    // Notificar cambio de assignee
    if (
      data.assigneeId &&
      data.assigneeId !== existing.assigneeId &&
      this.notificationService
    ) {
      await this.notificationService.notifyAssignment({
        taskId: updated.id,
        taskTitle: updated.title,
        assigneeId: data.assigneeId,
        assignedById: updatedById,
      }).catch(() => {});
    }

    return updated;
  }

  async complete(id: string, completedById: string): Promise<Task> {
    const existing = await this.findById(id);

    if (existing.status === 'completed') {
      throw new TaskAlreadyCompletedError(id);
    }

    if (existing.status === 'cancelled') {
      throw new TaskAlreadyCancelledError(id);
    }

    return this.repository.update(id, {
      status: 'completed',
    });
  }

  async reopen(id: string): Promise<Task> {
    const existing = await this.findById(id);

    if (existing.status === 'cancelled') {
      throw new TaskAlreadyCancelledError(id);
    }

    return this.repository.update(id, {
      status: 'pending',
    });
  }

  async cancel(id: string): Promise<Task> {
    const existing = await this.findById(id);

    if (existing.status === 'cancelled') {
      throw new TaskAlreadyCancelledError(id);
    }

    return this.repository.update(id, {
      status: 'cancelled',
    });
  }

  async delete(id: string): Promise<void> {
    // Verificar que existe
    await this.findById(id);
    await this.repository.delete(id);
  }

  async reassign(id: string, assigneeId: string | null, reassignedById: string): Promise<Task> {
    if (assigneeId) {
      await this.validateAssignee(assigneeId);
    }

    const updated = await this.repository.update(id, { assigneeId });

    if (assigneeId && this.notificationService) {
      await this.notificationService.notifyAssignment({
        taskId: updated.id,
        taskTitle: updated.title,
        assigneeId,
        assignedById: reassignedById,
      }).catch(() => {});
    }

    return updated;
  }

  // === Private Helpers ===

  private async validateAssignee(assigneeId: string): Promise<void> {
    if (!this.config.validateAssignee || !this.userDirectory) {
      return;
    }

    const canBeAssigned = this.config.allowInactiveAssignees
      ? await this.userDirectory.exists(assigneeId)
      : await this.userDirectory.canBeAssigned(assigneeId);

    if (!canBeAssigned) {
      throw new InvalidAssigneeError(assigneeId);
    }
  }

  private validateDueDate(dueDate: string): void {
    if (this.config.allowPastDueDates) {
      return;
    }

    const due = new Date(dueDate);
    const now = new Date();
    now.setHours(0, 0, 0, 0); // Comparar solo fechas, no horas

    if (due < now) {
      throw new InvalidDueDateError('Due date cannot be in the past');
    }
  }
}
```

### 4.8 Implementar Rutas (routes/tasks.routes.ts)

```typescript
// packages/tasks/api/src/routes/tasks.routes.ts

import { Router } from 'express';
import { asyncHandler, validate } from '@org/api-utils';
import {
  createTaskDtoSchema,
  updateTaskDtoSchema,
  taskFiltersSchema,
  taskIdParamSchema,
  reassignTaskDtoSchema,
} from '@org/tasks-types';
import { TasksService, TasksServiceDependencies } from '../services/tasks.service';

// Extender Request para incluir user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        roles?: string[];
      };
    }
  }
}

export interface TasksRouterConfig extends TasksServiceDependencies {
  /**
   * Middleware de autenticación a aplicar.
   * Si no se proporciona, las rutas no requieren auth.
   */
  authMiddleware?: Router;

  /**
   * Prefijo para las rutas (sin la barra inicial).
   * @default 'tasks'
   */
  routePrefix?: string;
}

/**
 * Crea el router de Express para el módulo Tasks.
 */
export function createTasksRouter(config: TasksRouterConfig): Router {
  const router = Router();
  const service = new TasksService(config);

  // Aplicar auth middleware si existe
  if (config.authMiddleware) {
    router.use(config.authMiddleware);
  }

  // GET /tasks - Listar tareas
  router.get(
    '/',
    validate({ query: taskFiltersSchema }),
    asyncHandler(async (req, res) => {
      const filters = req.query;
      const result = await service.findAllWithRelations(filters);
      res.json(result);
    })
  );

  // GET /tasks/:id - Obtener tarea por ID
  router.get(
    '/:id',
    validate({ params: taskIdParamSchema }),
    asyncHandler(async (req, res) => {
      const task = await service.findByIdWithRelations(req.params.id);
      res.json(task);
    })
  );

  // POST /tasks - Crear tarea
  router.post(
    '/',
    validate({ body: createTaskDtoSchema }),
    asyncHandler(async (req, res) => {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized', code: 'UNAUTHORIZED' });
        return;
      }

      const task = await service.create(req.body, userId);
      res.status(201).json(task);
    })
  );

  // PATCH /tasks/:id - Actualizar tarea
  router.patch(
    '/:id',
    validate({ params: taskIdParamSchema, body: updateTaskDtoSchema }),
    asyncHandler(async (req, res) => {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized', code: 'UNAUTHORIZED' });
        return;
      }

      const task = await service.update(req.params.id, req.body, userId);
      res.json(task);
    })
  );

  // DELETE /tasks/:id - Eliminar tarea
  router.delete(
    '/:id',
    validate({ params: taskIdParamSchema }),
    asyncHandler(async (req, res) => {
      await service.delete(req.params.id);
      res.status(204).send();
    })
  );

  // POST /tasks/:id/complete - Marcar como completada
  router.post(
    '/:id/complete',
    validate({ params: taskIdParamSchema }),
    asyncHandler(async (req, res) => {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized', code: 'UNAUTHORIZED' });
        return;
      }

      const task = await service.complete(req.params.id, userId);
      res.json(task);
    })
  );

  // POST /tasks/:id/reopen - Reabrir tarea
  router.post(
    '/:id/reopen',
    validate({ params: taskIdParamSchema }),
    asyncHandler(async (req, res) => {
      const task = await service.reopen(req.params.id);
      res.json(task);
    })
  );

  // POST /tasks/:id/cancel - Cancelar tarea
  router.post(
    '/:id/cancel',
    validate({ params: taskIdParamSchema }),
    asyncHandler(async (req, res) => {
      const task = await service.cancel(req.params.id);
      res.json(task);
    })
  );

  // POST /tasks/:id/reassign - Reasignar tarea
  router.post(
    '/:id/reassign',
    validate({ params: taskIdParamSchema, body: reassignTaskDtoSchema }),
    asyncHandler(async (req, res) => {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized', code: 'UNAUTHORIZED' });
        return;
      }

      const task = await service.reassign(req.params.id, req.body.assigneeId, userId);
      res.json(task);
    })
  );

  return router;
}
```

### 4.9 Implementar Index (index.ts)

```typescript
// packages/tasks/api/src/index.ts

// Rutas
export { createTasksRouter } from './routes/tasks.routes';
export type { TasksRouterConfig } from './routes/tasks.routes';

// Servicios
export { TasksService } from './services/tasks.service';
export type { TasksServiceDependencies } from './services/tasks.service';

// Puertos (interfaces que las apps implementan)
export type { TaskRepository } from './ports/repository';
export type {
  UserDirectory,
  NotificationService,
  TasksModuleConfig,
} from './ports/external';

// Errores
export {
  TaskNotFoundError,
  TaskAlreadyCompletedError,
  TaskAlreadyCancelledError,
  InvalidAssigneeError,
  InvalidDueDateError,
} from './errors/tasks.errors';
```

### 4.10 Verificar Paquete API

```bash
cd packages/${MODULE_NAME}/api
pnpm install
pnpm build
pnpm typecheck
```

**✅ Checkpoint:** Paquete API compilando sin errores.

---

## 5. Crear Paquete Client

El paquete Client proporciona un cliente HTTP tipado y hooks de React Query para consumir la API.

### 5.1 package.json

```bash
MODULE_NAME="tasks"

cat > packages/${MODULE_NAME}/client/package.json << EOF
{
  "name": "@org/${MODULE_NAME}-client",
  "version": "0.0.1",
  "description": "HTTP client and React Query hooks for ${MODULE_NAME} module",
  "main": "./dist/index.js",
  "module": "./dist/index.mjs",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "import": "./dist/index.mjs",
      "require": "./dist/index.js",
      "types": "./dist/index.d.ts"
    }
  },
  "files": ["dist"],
  "scripts": {
    "build": "tsup src/index.ts --format cjs,esm --dts --clean",
    "dev": "tsup src/index.ts --format cjs,esm --dts --watch",
    "lint": "eslint src/",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "clean": "rm -rf dist .turbo"
  },
  "dependencies": {
    "@org/types": "workspace:*",
    "@org/${MODULE_NAME}-types": "workspace:*",
    "@org/api-client": "workspace:*"
  },
  "devDependencies": {
    "@tanstack/react-query": "^5.17.0",
    "@types/react": "^18.2.48",
    "react": "^18.2.0",
    "tsup": "^8.0.1",
    "typescript": "^5.3.3",
    "vitest": "^1.2.0"
  },
  "peerDependencies": {
    "@tanstack/react-query": "^5.0.0",
    "react": "^18.0.0"
  },
  "publishConfig": {
    "access": "restricted"
  }
}
EOF
```

### 5.2 tsconfig.json

```bash
cat > packages/${MODULE_NAME}/client/tsconfig.json << 'EOF'
{
  "extends": "../../../tsconfig.react.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src/**/*"]
}
EOF
```

### 5.3 Estructura de Archivos

```bash
touch packages/${MODULE_NAME}/client/src/{index,api,context,hooks,keys}.ts
```

Estructura:
```
client/src/
├── index.ts    # Exporta todo
├── api.ts      # Cliente HTTP tipado
├── context.ts  # React Context y Provider
├── hooks.ts    # React Query hooks
└── keys.ts     # Query key factory
```

### 5.4 Implementar Cliente API (api.ts)

```typescript
// packages/tasks/client/src/api.ts

import type { PaginatedResponse } from '@org/types';
import type {
  Task,
  TaskWithRelations,
  CreateTaskDto,
  UpdateTaskDto,
  TaskFilters,
} from '@org/tasks-types';
import { createFetchClient, type FetchClientConfig } from '@org/api-client';

/**
 * Interfaz del cliente de Tasks.
 */
export interface TasksClient {
  /**
   * Lista tareas con filtros y paginación.
   */
  list(filters?: TaskFilters): Promise<PaginatedResponse<TaskWithRelations>>;

  /**
   * Obtiene una tarea por ID.
   */
  getById(id: string): Promise<TaskWithRelations>;

  /**
   * Crea una nueva tarea.
   */
  create(data: CreateTaskDto): Promise<Task>;

  /**
   * Actualiza una tarea existente.
   */
  update(id: string, data: UpdateTaskDto): Promise<Task>;

  /**
   * Elimina una tarea.
   */
  delete(id: string): Promise<void>;

  /**
   * Marca una tarea como completada.
   */
  complete(id: string): Promise<Task>;

  /**
   * Reabre una tarea completada.
   */
  reopen(id: string): Promise<Task>;

  /**
   * Cancela una tarea.
   */
  cancel(id: string): Promise<Task>;

  /**
   * Reasigna una tarea a otro usuario.
   */
  reassign(id: string, assigneeId: string | null): Promise<Task>;
}

export interface CreateTasksClientConfig extends Omit<FetchClientConfig, 'baseUrl'> {
  /**
   * URL base de la API.
   * @example 'https://api.example.com'
   */
  baseUrl: string;

  /**
   * Prefijo de las rutas de tasks.
   * @default '/api/v1/tasks'
   */
  basePath?: string;
}

/**
 * Crea una instancia del cliente de Tasks.
 */
export function createTasksClient(config: CreateTasksClientConfig): TasksClient {
  const { basePath = '/api/v1/tasks', ...fetchConfig } = config;
  
  const client = createFetchClient({
    ...fetchConfig,
    retry: config.retry ?? {
      maxRetries: 2,
      baseDelay: 1000,
      maxDelay: 5000,
    },
  });

  return {
    list: (filters) =>
      client.get<PaginatedResponse<TaskWithRelations>>(basePath, {
        params: filters as Record<string, string | number | boolean | undefined>,
      }),

    getById: (id) =>
      client.get<TaskWithRelations>(`${basePath}/${id}`),

    create: (data) =>
      client.post<Task>(basePath, data),

    update: (id, data) =>
      client.patch<Task>(`${basePath}/${id}`, data),

    delete: (id) =>
      client.delete(`${basePath}/${id}`),

    complete: (id) =>
      client.post<Task>(`${basePath}/${id}/complete`),

    reopen: (id) =>
      client.post<Task>(`${basePath}/${id}/reopen`),

    cancel: (id) =>
      client.post<Task>(`${basePath}/${id}/cancel`),

    reassign: (id, assigneeId) =>
      client.post<Task>(`${basePath}/${id}/reassign`, { assigneeId }),
  };
}
```

### 5.5 Implementar Query Keys (keys.ts)

```typescript
// packages/tasks/client/src/keys.ts

import type { TaskFilters } from '@org/tasks-types';

/**
 * Factory de query keys para el módulo Tasks.
 * Garantiza consistencia en los keys de React Query.
 */
export const taskKeys = {
  /**
   * Key base para todas las queries de tasks.
   */
  all: ['tasks'] as const,

  /**
   * Key para todas las listas de tasks.
   */
  lists: () => [...taskKeys.all, 'list'] as const,

  /**
   * Key para una lista específica con filtros.
   */
  list: (filters?: TaskFilters) => [...taskKeys.lists(), filters] as const,

  /**
   * Key para todos los detalles de tasks.
   */
  details: () => [...taskKeys.all, 'detail'] as const,

  /**
   * Key para el detalle de una task específica.
   */
  detail: (id: string) => [...taskKeys.details(), id] as const,
} as const;

/**
 * Tipos de los query keys (útil para tipado fuerte).
 */
export type TaskQueryKeys = typeof taskKeys;
```

### 5.6 Implementar Context (context.tsx)

```typescript
// packages/tasks/client/src/context.ts

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { createTasksClient, type TasksClient, type CreateTasksClientConfig } from './api';

interface TasksContextValue {
  client: TasksClient;
}

const TasksContext = createContext<TasksContextValue | null>(null);

export interface TasksProviderProps extends CreateTasksClientConfig {
  children: ReactNode;
}

/**
 * Provider que configura el cliente de Tasks.
 * Debe envolver los componentes que usen los hooks de Tasks.
 */
export function TasksProvider({ children, ...config }: TasksProviderProps) {
  const client = useMemo(
    () => createTasksClient(config),
    [config.baseUrl, config.basePath]
    // Nota: No incluimos getToken porque puede cambiar frecuentemente
    // y no queremos recrear el cliente en cada render
  );

  const value = useMemo(() => ({ client }), [client]);

  return (
    <TasksContext.Provider value={value}>
      {children}
    </TasksContext.Provider>
  );
}

/**
 * Hook para acceder al cliente de Tasks.
 * Debe usarse dentro de TasksProvider.
 */
export function useTasksClient(): TasksClient {
  const context = useContext(TasksContext);
  
  if (!context) {
    throw new Error(
      'useTasksClient must be used within a TasksProvider. ' +
      'Wrap your app with <TasksProvider> to fix this error.'
    );
  }
  
  return context.client;
}

/**
 * Hook para verificar si el provider está disponible.
 */
export function useTasksClientOptional(): TasksClient | null {
  const context = useContext(TasksContext);
  return context?.client ?? null;
}
```

### 5.7 Implementar Hooks (hooks.ts)

```typescript
// packages/tasks/client/src/hooks.ts

import {
  useQuery,
  useMutation,
  useQueryClient,
  type UseQueryResult,
  type UseMutationResult,
  type UseQueryOptions,
  type UseMutationOptions,
} from '@tanstack/react-query';
import type { PaginatedResponse } from '@org/types';
import type {
  Task,
  TaskWithRelations,
  CreateTaskDto,
  UpdateTaskDto,
  TaskFilters,
} from '@org/tasks-types';
import { ApiError } from '@org/api-client';
import { useTasksClient } from './context';
import { taskKeys } from './keys';

// ============================================
// Query Hooks
// ============================================

/**
 * Hook para listar tareas con filtros.
 */
export function useTasks(
  filters?: TaskFilters,
  options?: Omit<UseQueryOptions<PaginatedResponse<TaskWithRelations>, ApiError>, 'queryKey' | 'queryFn'>
): UseQueryResult<PaginatedResponse<TaskWithRelations>, ApiError> {
  const client = useTasksClient();
  
  return useQuery({
    queryKey: taskKeys.list(filters),
    queryFn: () => client.list(filters),
    staleTime: 30_000, // 30 segundos
    ...options,
  });
}

/**
 * Hook para obtener una tarea por ID.
 */
export function useTask(
  id: string,
  options?: Omit<UseQueryOptions<TaskWithRelations, ApiError>, 'queryKey' | 'queryFn'>
): UseQueryResult<TaskWithRelations, ApiError> {
  const client = useTasksClient();
  
  return useQuery({
    queryKey: taskKeys.detail(id),
    queryFn: () => client.getById(id),
    staleTime: 60_000, // 1 minuto
    ...options,
  });
}

// ============================================
// Mutation Hooks
// ============================================

interface CreateTaskContext {
  previousTasks?: PaginatedResponse<TaskWithRelations>;
}

/**
 * Hook para crear una tarea.
 */
export function useCreateTask(
  options?: Omit<UseMutationOptions<Task, ApiError, CreateTaskDto, CreateTaskContext>, 'mutationFn'>
): UseMutationResult<Task, ApiError, CreateTaskDto, CreateTaskContext> {
  const client = useTasksClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data) => client.create(data),
    onSuccess: (newTask, _variables, _context) => {
      // Invalidar listas para refetch
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
      
      // Añadir al cache de detalles
      queryClient.setQueryData(taskKeys.detail(newTask.id), newTask);
    },
    ...options,
  });
}

interface UpdateTaskVariables {
  id: string;
  data: UpdateTaskDto;
}

/**
 * Hook para actualizar una tarea.
 */
export function useUpdateTask(
  options?: Omit<UseMutationOptions<Task, ApiError, UpdateTaskVariables>, 'mutationFn'>
): UseMutationResult<Task, ApiError, UpdateTaskVariables> {
  const client = useTasksClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => client.update(id, data),
    onSuccess: (updatedTask) => {
      // Actualizar cache de detalle
      queryClient.setQueryData(taskKeys.detail(updatedTask.id), updatedTask);
      
      // Invalidar listas
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
    },
    ...options,
  });
}

/**
 * Hook para eliminar una tarea.
 */
export function useDeleteTask(
  options?: Omit<UseMutationOptions<void, ApiError, string>, 'mutationFn'>
): UseMutationResult<void, ApiError, string> {
  const client = useTasksClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => client.delete(id),
    onSuccess: (_data, deletedId) => {
      // Remover del cache de detalles
      queryClient.removeQueries({ queryKey: taskKeys.detail(deletedId) });
      
      // Invalidar listas
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
    },
    ...options,
  });
}

/**
 * Hook para completar una tarea.
 */
export function useCompleteTask(
  options?: Omit<UseMutationOptions<Task, ApiError, string>, 'mutationFn'>
): UseMutationResult<Task, ApiError, string> {
  const client = useTasksClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => client.complete(id),
    onSuccess: (updatedTask) => {
      queryClient.setQueryData(taskKeys.detail(updatedTask.id), updatedTask);
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
    },
    ...options,
  });
}

/**
 * Hook para reabrir una tarea.
 */
export function useReopenTask(
  options?: Omit<UseMutationOptions<Task, ApiError, string>, 'mutationFn'>
): UseMutationResult<Task, ApiError, string> {
  const client = useTasksClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => client.reopen(id),
    onSuccess: (updatedTask) => {
      queryClient.setQueryData(taskKeys.detail(updatedTask.id), updatedTask);
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
    },
    ...options,
  });
}

/**
 * Hook para cancelar una tarea.
 */
export function useCancelTask(
  options?: Omit<UseMutationOptions<Task, ApiError, string>, 'mutationFn'>
): UseMutationResult<Task, ApiError, string> {
  const client = useTasksClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => client.cancel(id),
    onSuccess: (updatedTask) => {
      queryClient.setQueryData(taskKeys.detail(updatedTask.id), updatedTask);
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
    },
    ...options,
  });
}

interface ReassignTaskVariables {
  id: string;
  assigneeId: string | null;
}

/**
 * Hook para reasignar una tarea.
 */
export function useReassignTask(
  options?: Omit<UseMutationOptions<Task, ApiError, ReassignTaskVariables>, 'mutationFn'>
): UseMutationResult<Task, ApiError, ReassignTaskVariables> {
  const client = useTasksClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, assigneeId }) => client.reassign(id, assigneeId),
    onSuccess: (updatedTask) => {
      queryClient.setQueryData(taskKeys.detail(updatedTask.id), updatedTask);
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
    },
    ...options,
  });
}

// ============================================
// Utility Hooks
// ============================================

/**
 * Hook para invalidar todas las queries de Tasks.
 */
export function useInvalidateTasks() {
  const queryClient = useQueryClient();
  
  return {
    invalidateAll: () => queryClient.invalidateQueries({ queryKey: taskKeys.all }),
    invalidateLists: () => queryClient.invalidateQueries({ queryKey: taskKeys.lists() }),
    invalidateDetail: (id: string) => queryClient.invalidateQueries({ queryKey: taskKeys.detail(id) }),
  };
}

/**
 * Hook para prefetch de una tarea.
 * Útil para hover sobre items de lista.
 */
export function usePrefetchTask() {
  const client = useTasksClient();
  const queryClient = useQueryClient();

  return (id: string) => {
    queryClient.prefetchQuery({
      queryKey: taskKeys.detail(id),
      queryFn: () => client.getById(id),
      staleTime: 60_000,
    });
  };
}
```

### 5.8 Implementar Index (index.ts)

```typescript
// packages/tasks/client/src/index.ts

// Cliente API
export { createTasksClient } from './api';
export type { TasksClient, CreateTasksClientConfig } from './api';

// Context y Provider
export { TasksProvider, useTasksClient, useTasksClientOptional } from './context';
export type { TasksProviderProps } from './context';

// Query Keys
export { taskKeys } from './keys';
export type { TaskQueryKeys } from './keys';

// Hooks - Queries
export { useTasks, useTask } from './hooks';

// Hooks - Mutations
export {
  useCreateTask,
  useUpdateTask,
  useDeleteTask,
  useCompleteTask,
  useReopenTask,
  useCancelTask,
  useReassignTask,
} from './hooks';

// Hooks - Utilities
export { useInvalidateTasks, usePrefetchTask } from './hooks';

// Re-exportar tipos del módulo types (conveniencia)
export type {
  Task,
  TaskWithRelations,
  TaskSummary,
  TaskStatus,
  TaskPriority,
  CreateTaskDto,
  UpdateTaskDto,
  TaskFilters,
} from '@org/tasks-types';
```

### 5.9 Verificar Paquete Client

```bash
cd packages/${MODULE_NAME}/client
pnpm install
pnpm build
pnpm typecheck
```

**✅ Checkpoint:** Paquete Client compilando sin errores.

---

## 6. Crear Paquete UI

El paquete UI contiene componentes React reutilizables específicos del módulo.

### 6.1 package.json

```bash
MODULE_NAME="tasks"

cat > packages/${MODULE_NAME}/ui/package.json << EOF
{
  "name": "@org/${MODULE_NAME}-ui",
  "version": "0.0.1",
  "description": "React UI components for ${MODULE_NAME} module",
  "main": "./dist/index.js",
  "module": "./dist/index.mjs",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "import": "./dist/index.mjs",
      "require": "./dist/index.js",
      "types": "./dist/index.d.ts"
    }
  },
  "files": ["dist"],
  "scripts": {
    "build": "tsup src/index.ts --format cjs,esm --dts --clean",
    "dev": "tsup src/index.ts --format cjs,esm --dts --watch",
    "lint": "eslint src/",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "clean": "rm -rf dist .turbo"
  },
  "dependencies": {
    "@org/types": "workspace:*",
    "@org/${MODULE_NAME}-types": "workspace:*",
    "@org/${MODULE_NAME}-client": "workspace:*",
    "@org/ui-core": "workspace:*"
  },
  "devDependencies": {
    "@tanstack/react-query": "^5.17.0",
    "@types/react": "^18.2.48",
    "react": "^18.2.0",
    "tsup": "^8.0.1",
    "typescript": "^5.3.3",
    "vitest": "^1.2.0"
  },
  "peerDependencies": {
    "@tanstack/react-query": "^5.0.0",
    "react": "^18.0.0"
  },
  "publishConfig": {
    "access": "restricted"
  }
}
EOF
```

### 6.2 tsconfig.json

```bash
cat > packages/${MODULE_NAME}/ui/tsconfig.json << 'EOF'
{
  "extends": "../../../tsconfig.react.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src/**/*"]
}
EOF
```

### 6.3 Estructura de Archivos

```bash
mkdir -p packages/${MODULE_NAME}/ui/src/{components,i18n,utils}
touch packages/${MODULE_NAME}/ui/src/index.ts
touch packages/${MODULE_NAME}/ui/src/i18n/{types,context,es,en}.ts
touch packages/${MODULE_NAME}/ui/src/utils/format.ts
```

Estructura:
```
ui/src/
├── index.ts
├── components/
│   ├── TaskCard.tsx
│   ├── TaskList.tsx
│   ├── TaskForm.tsx
│   ├── TaskFilters.tsx
│   ├── TaskStatusBadge.tsx
│   ├── TaskPriorityBadge.tsx
│   └── skeletons/
│       ├── TaskCardSkeleton.tsx
│       └── TaskListSkeleton.tsx
├── i18n/
│   ├── types.ts
│   ├── context.tsx
│   ├── es.ts
│   └── en.ts
└── utils/
    └── format.ts
```

### 6.4 Implementar i18n (i18n/types.ts)

```typescript
// packages/tasks/ui/src/i18n/types.ts

/**
 * Traducciones del módulo Tasks.
 * Las apps proporcionan estas traducciones.
 */
export interface TasksTranslations {
  status: {
    pending: string;
    in_progress: string;
    completed: string;
    cancelled: string;
  };
  priority: {
    low: string;
    medium: string;
    high: string;
    urgent: string;
  };
  list: {
    title: string;
    empty: {
      title: string;
      description: string;
    };
    error: {
      title: string;
      description: string;
      retry: string;
    };
  };
  card: {
    dueDate: string;
    overdue: string;
    noDueDate: string;
    unassigned: string;
  };
  form: {
    title: {
      label: string;
      placeholder: string;
      required: string;
      maxLength: string;
    };
    description: {
      label: string;
      placeholder: string;
    };
    status: {
      label: string;
    };
    priority: {
      label: string;
    };
    dueDate: {
      label: string;
      placeholder: string;
    };
    assignee: {
      label: string;
      placeholder: string;
    };
    tags: {
      label: string;
      placeholder: string;
    };
    submit: {
      create: string;
      update: string;
    };
    cancel: string;
  };
  filters: {
    search: {
      placeholder: string;
    };
    status: {
      label: string;
      all: string;
    };
    priority: {
      label: string;
      all: string;
    };
    assignee: {
      label: string;
      all: string;
      unassigned: string;
    };
    clear: string;
  };
  actions: {
    complete: string;
    reopen: string;
    cancel: string;
    delete: string;
    edit: string;
  };
  confirmations: {
    delete: {
      title: string;
      message: string;
      confirm: string;
      cancel: string;
    };
  };
}
```

### 6.5 Implementar i18n/es.ts

```typescript
// packages/tasks/ui/src/i18n/es.ts

import type { TasksTranslations } from './types';

export const es: TasksTranslations = {
  status: {
    pending: 'Pendiente',
    in_progress: 'En progreso',
    completed: 'Completada',
    cancelled: 'Cancelada',
  },
  priority: {
    low: 'Baja',
    medium: 'Media',
    high: 'Alta',
    urgent: 'Urgente',
  },
  list: {
    title: 'Tareas',
    empty: {
      title: 'No hay tareas',
      description: 'Crea tu primera tarea para comenzar.',
    },
    error: {
      title: 'Error al cargar',
      description: 'No pudimos cargar las tareas.',
      retry: 'Reintentar',
    },
  },
  card: {
    dueDate: 'Vence',
    overdue: 'Vencida',
    noDueDate: 'Sin fecha límite',
    unassigned: 'Sin asignar',
  },
  form: {
    title: {
      label: 'Título',
      placeholder: 'Escribe el título de la tarea',
      required: 'El título es obligatorio',
      maxLength: 'El título no puede exceder 200 caracteres',
    },
    description: {
      label: 'Descripción',
      placeholder: 'Describe la tarea (opcional)',
    },
    status: {
      label: 'Estado',
    },
    priority: {
      label: 'Prioridad',
    },
    dueDate: {
      label: 'Fecha límite',
      placeholder: 'Selecciona una fecha',
    },
    assignee: {
      label: 'Asignar a',
      placeholder: 'Selecciona un usuario',
    },
    tags: {
      label: 'Etiquetas',
      placeholder: 'Añadir etiqueta...',
    },
    submit: {
      create: 'Crear tarea',
      update: 'Guardar cambios',
    },
    cancel: 'Cancelar',
  },
  filters: {
    search: {
      placeholder: 'Buscar tareas...',
    },
    status: {
      label: 'Estado',
      all: 'Todos los estados',
    },
    priority: {
      label: 'Prioridad',
      all: 'Todas las prioridades',
    },
    assignee: {
      label: 'Asignado a',
      all: 'Todos',
      unassigned: 'Sin asignar',
    },
    clear: 'Limpiar filtros',
  },
  actions: {
    complete: 'Completar',
    reopen: 'Reabrir',
    cancel: 'Cancelar tarea',
    delete: 'Eliminar',
    edit: 'Editar',
  },
  confirmations: {
    delete: {
      title: '¿Eliminar tarea?',
      message: 'Esta acción no se puede deshacer.',
      confirm: 'Eliminar',
      cancel: 'Cancelar',
    },
  },
};
```

### 6.6 Implementar i18n/en.ts

```typescript
// packages/tasks/ui/src/i18n/en.ts

import type { TasksTranslations } from './types';

export const en: TasksTranslations = {
  status: {
    pending: 'Pending',
    in_progress: 'In Progress',
    completed: 'Completed',
    cancelled: 'Cancelled',
  },
  priority: {
    low: 'Low',
    medium: 'Medium',
    high: 'High',
    urgent: 'Urgent',
  },
  list: {
    title: 'Tasks',
    empty: {
      title: 'No tasks',
      description: 'Create your first task to get started.',
    },
    error: {
      title: 'Failed to load',
      description: 'We could not load the tasks.',
      retry: 'Retry',
    },
  },
  card: {
    dueDate: 'Due',
    overdue: 'Overdue',
    noDueDate: 'No due date',
    unassigned: 'Unassigned',
  },
  form: {
    title: {
      label: 'Title',
      placeholder: 'Enter task title',
      required: 'Title is required',
      maxLength: 'Title cannot exceed 200 characters',
    },
    description: {
      label: 'Description',
      placeholder: 'Describe the task (optional)',
    },
    status: {
      label: 'Status',
    },
    priority: {
      label: 'Priority',
    },
    dueDate: {
      label: 'Due date',
      placeholder: 'Select a date',
    },
    assignee: {
      label: 'Assign to',
      placeholder: 'Select a user',
    },
    tags: {
      label: 'Tags',
      placeholder: 'Add tag...',
    },
    submit: {
      create: 'Create task',
      update: 'Save changes',
    },
    cancel: 'Cancel',
  },
  filters: {
    search: {
      placeholder: 'Search tasks...',
    },
    status: {
      label: 'Status',
      all: 'All statuses',
    },
    priority: {
      label: 'Priority',
      all: 'All priorities',
    },
    assignee: {
      label: 'Assigned to',
      all: 'Everyone',
      unassigned: 'Unassigned',
    },
    clear: 'Clear filters',
  },
  actions: {
    complete: 'Complete',
    reopen: 'Reopen',
    cancel: 'Cancel task',
    delete: 'Delete',
    edit: 'Edit',
  },
  confirmations: {
    delete: {
      title: 'Delete task?',
      message: 'This action cannot be undone.',
      confirm: 'Delete',
      cancel: 'Cancel',
    },
  },
};
```

### 6.7 Implementar Context i18n (i18n/context.tsx)

```typescript
// packages/tasks/ui/src/i18n/context.tsx

import { createContext, useContext, type ReactNode } from 'react';
import type { TasksTranslations } from './types';
import { en } from './en';

const TasksI18nContext = createContext<TasksTranslations>(en);

export interface TasksI18nProviderProps {
  translations: TasksTranslations;
  children: ReactNode;
}

/**
 * Provider de traducciones para componentes de Tasks.
 */
export function TasksI18nProvider({ translations, children }: TasksI18nProviderProps) {
  return (
    <TasksI18nContext.Provider value={translations}>
      {children}
    </TasksI18nContext.Provider>
  );
}

/**
 * Hook para acceder a las traducciones.
 */
export function useTasksI18n(): TasksTranslations {
  return useContext(TasksI18nContext);
}
```

El documento es muy extenso. Voy a continuar con los componentes UI en la siguiente parte del archivo...

---

## Continuará en la siguiente parte...

**Nota:** Este documento continúa con:
- 6.8 Implementar componentes (TaskStatusBadge, TaskPriorityBadge, TaskCard, TaskList, TaskForm, TaskFilters)
- 6.9 Implementar skeletons
- 6.10 Index de UI
- 7. Testing
- 8. Documentación
- 9. Checklist de Publicación

Para mantener el archivo manejable, se dividirá en partes.

---

**Documento creado para KameleonLabs**
