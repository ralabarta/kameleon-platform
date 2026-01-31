# AGENTS.md - Backend (Node.js/Express/TypeScript)

Este archivo guía a los agentes de IA (Claude, Copilot, Gemini, Codex, etc.) para trabajar correctamente con el backend de la plataforma KameleonLabs.

---

## Descripción del Proyecto

Backend modular basado en Express/TypeScript que sigue principios de arquitectura hexagonal (puertos y adaptadores). Forma parte de un monorepo gestionado con pnpm y Turborepo.

**Enfoque arquitectónico:** Backend reutilizable + Client SDK + Componentes UI (sin páginas completas)

---

## Módulos del Sistema

### Módulos de Dominio (Full) - con api/, client/, ui/
| Módulo | Descripción | Package |
|--------|-------------|---------|
| `auth` | Autenticación y usuarios | `@org/auth-api` |
| `tasks` | Gestión de tareas | `@org/tasks-api` |
| `projects` | Gestión de proyectos | `@org/projects-api` |
| `contacts` | Contactos y empresas | `@org/contacts-api` |
| `deals` | Oportunidades/ventas | `@org/deals-api` |
| `files` | Gestión de archivos | `@org/files-api` |
| `notifications` | Notificaciones multicanal | `@org/notifications-api` |

### Módulos de Infraestructura (Slim) - solo api/, client/
| Módulo | Descripción | Package |
|--------|-------------|---------|
| `logs` | Sistema de logging | `@org/logs-api` |
| `audit` | Auditoría de acciones | `@org/audit-api` |
| `config` | Configuración dinámica | `@org/config-api` |
| `feature-flags` | Feature toggles | `@org/feature-flags` |

---

## Estructura del Proyecto

```
kameleon-platform/
├── apps/
│   └── cliente-x/
│       └── api/
│           ├── src/
│           │   ├── adapters/       # Implementaciones de puertos
│           │   ├── config/         # Configuración de la app
│           │   └── index.ts        # Entry point
│           ├── prisma/
│           │   └── schema.prisma   # Schema compuesto (generado)
│           └── package.json
│
├── packages/
│   ├── shared/                     # Paquetes transversales
│   │   ├── api-utils/              # @org/api-utils
│   │   ├── api-client/             # @org/api-client
│   │   ├── types/                  # @org/types
│   │   ├── feature-flags/          # @org/feature-flags
│   │   └── testing/                # @org/testing
│   │
│   ├── auth/                       # Módulo full
│   │   ├── api/
│   │   ├── client/
│   │   └── ui/
│   │
│   ├── tasks/                      # Módulo full
│   │   ├── api/
│   │   ├── client/
│   │   └── ui/
│   │
│   └── logs/                       # Módulo slim
│       ├── api/
│       └── client/
│
├── tools/
│   ├── compose-schema.js           # Compositor de Prisma schemas
│   └── generate-client.js          # Generador de clients desde OpenAPI
│
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
└── tsconfig.base.json
```

---

## Comandos de Setup

```bash
# Instalar dependencias (desde raíz del monorepo)
pnpm install

# Componer schema de Prisma para cliente específico
pnpm db:compose:cliente-x

# Generar cliente Prisma
cd apps/cliente-x/api && npx prisma generate

# Ejecutar migraciones
npx prisma migrate dev
```

## Comandos de Desarrollo

```bash
# Servidor de desarrollo (todo el monorepo)
pnpm dev

# Solo backend de un cliente
pnpm --filter @org/cliente-x-api dev

# Build
pnpm build

# Linting
pnpm lint

# Type checking
pnpm typecheck

# Formatear código
pnpm format

# Limpiar builds
pnpm clean
```

## Comandos de Testing

```bash
# Correr todos los tests
pnpm test

# Tests de un paquete específico
pnpm --filter @org/tasks-api test

# Tests con coverage
pnpm test -- --coverage

# Tests en modo watch
pnpm test -- --watch
```

---

## Paquetes Compartidos (@org/*)

### @org/types - Tipos Comunes
```typescript
// Identificadores
export type UserId = string;
export type EntityId = string;

// Usuario y Claims
export interface UserSummary { id: UserId; email: string; name?: string; }
export interface AuthClaims { sub: UserId; email: string; roles: string[]; }

// Paginación
export interface PaginationParams { page?: number; pageSize?: number; cursor?: string; }
export interface PaginatedResponse<T> {
  data: T[];
  pagination: { total: number; page: number; pageSize: number; totalPages: number; hasNext: boolean; hasPrev: boolean; };
}

// Timestamps
export interface Timestamps { createdAt: Date; updatedAt: Date; }
export interface SoftDelete { deletedAt?: Date; }
```

### @org/api-utils - Utilidades Backend
```typescript
// Exports disponibles
export * from './async-handler';
export * from './error-middleware';
export * from './validate';
export * from './domain-error';
export * from './request-id';
export * from './logger';
```

---

## Estilo de Código y Convenciones

### TypeScript
- **Modo estricto habilitado** (`strict: true` en tsconfig)
- Usar tipos explícitos en parámetros de funciones públicas
- Preferir `interface` sobre `type` para objetos
- Usar `unknown` en lugar de `any` siempre que sea posible

### Estructura de Módulo API

```
packages/<module>/api/
├── src/
│   ├── domain/         # Entidades y reglas de negocio
│   │   └── task.ts
│   ├── ports/          # Interfaces (repository, external services)
│   │   ├── task-repository.ts
│   │   └── user-directory.ts
│   ├── services/       # Lógica de aplicación
│   │   └── tasks.service.ts
│   ├── routes/         # Endpoints Express
│   │   └── tasks.routes.ts
│   ├── schemas/        # Zod schemas + OpenAPI
│   │   └── task.schema.ts
│   ├── errors/         # Errores de dominio
│   │   └── task-errors.ts
│   ├── openapi.ts      # Definición OpenAPI
│   └── index.ts        # Exports públicos
├── prisma/
│   └── <module>.prisma # Fragmento de schema
├── migrations/         # Scripts de migración entre versiones
└── package.json
```

---

## Patrones de Código

### Async Handler (evita try-catch en cada ruta)
```typescript
import { asyncHandler } from '@org/api-utils';

router.get('/:id', asyncHandler(async (req, res) => {
  const task = await service.findById(req.params.id);
  res.json(task);
}));
```

### Validación con Zod + OpenAPI
```typescript
import { z } from 'zod';
import { extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';

extendZodWithOpenApi(z);

export const TaskStatusSchema = z.enum(['pending', 'in_progress', 'completed']).openapi({
  description: 'Task status',
  example: 'pending',
});

export const CreateTaskDtoSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title too long'),
  description: z.string().max(2000).optional(),
  status: TaskStatusSchema.optional().default('pending'),
  priority: z.enum(['low', 'medium', 'high']).optional().default('medium'),
}).openapi('CreateTaskDto');

// Tipos inferidos
export type CreateTaskDto = z.infer<typeof CreateTaskDtoSchema>;
```

### Middleware de Validación
```typescript
import { validate } from '@org/api-utils';

router.post('/',
  validate({ body: CreateTaskDtoSchema }),
  asyncHandler(async (req, res) => {
    // req.body está tipado y validado
  })
);

router.get('/',
  validate({ query: TaskFiltersSchema }),
  asyncHandler(async (req, res) => {
    // req.query está tipado y validado
  })
);

router.get('/:id',
  validate({ params: TaskIdParamSchema }),
  asyncHandler(async (req, res) => {
    // req.params está tipado y validado
  })
);
```

### Errores de Dominio
```typescript
import { 
  DomainError, 
  NotFoundError, 
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
  ValidationError 
} from '@org/api-utils';

// Errores predefinidos
throw new NotFoundError('Task', taskId);           // 404
throw new UnauthorizedError('Authentication required'); // 401
throw new ForbiddenError('Insufficient permissions');   // 403
throw new ConflictError('Resource already exists');     // 409
throw new ValidationError([{ path: 'email', message: 'Invalid email' }]); // 400

// Error personalizado
throw new DomainError('TASK_ALREADY_COMPLETED', 'La tarea ya está completada', 409);
```

### Request ID Middleware
```typescript
import { requestIdMiddleware } from '@org/api-utils';

app.use(requestIdMiddleware);
// req.id ahora contiene un UUID único por request
// Header x-request-id se incluye en respuestas
```

### Logger con Pino
```typescript
import { logger, createChildLogger } from '@org/api-utils';

// Logger global
logger.info({ userId: user.id }, 'User logged in');
logger.error({ err, requestId: req.id }, 'Operation failed');

// Logger con contexto
const log = createChildLogger({ module: 'tasks', requestId: req.id });
log.info('Processing task creation');
```

### Puertos (Interfaces)
```typescript
// packages/tasks/api/src/ports/task-repository.ts
import type { Task, CreateTaskData, UpdateTaskData, TaskFilters } from '../domain/task';
import type { PaginationParams, PaginatedResponse } from '@org/types';

export interface TaskRepository {
  findById(id: string): Promise<Task | null>;
  findAll(filters: TaskFilters, pagination?: PaginationParams): Promise<PaginatedResponse<Task>>;
  create(data: CreateTaskData): Promise<Task>;
  update(id: string, data: UpdateTaskData): Promise<Task>;
  delete(id: string): Promise<void>;
  exists(id: string): Promise<boolean>;
}
```

### Servicio con Configuración
```typescript
// packages/tasks/api/src/services/tasks.service.ts
export interface TasksServiceConfig {
  userDirectory?: UserDirectory;
  validateAssignee?: boolean;
}

export class TasksService {
  constructor(
    private repository: TaskRepository,
    config: TasksServiceConfig = {}
  ) {
    this.userDirectory = config.userDirectory ?? noopUserDirectory;
    this.validateAssignee = config.validateAssignee ?? false;
  }

  async findById(id: string): Promise<Task> {
    const task = await this.repository.findById(id);
    if (!task) throw new TaskNotFoundError(id);
    return task;
  }
}
```

### Router Factory
```typescript
// packages/tasks/api/src/routes/tasks.routes.ts
export interface TasksRouterConfig extends TasksServiceConfig {
  repository: TaskRepository;
}

export function createTasksRouter(config: TasksRouterConfig) {
  const router = Router();
  const service = new TasksService(config.repository, config);

  router.get('/', validate({ query: TaskFiltersSchema }), asyncHandler(async (req, res) => {
    const result = await service.findAll(req.query);
    res.json(result);
  }));

  router.post('/', validate({ body: CreateTaskDtoSchema }), asyncHandler(async (req, res) => {
    const task = await service.create({ ...req.body, createdById: req.user!.id });
    res.status(201).json(task);
  }));

  return router;
}
```

### Adaptadores (en apps cliente)
```typescript
// apps/cliente-x/api/src/adapters/prisma-task-repository.ts
import { PrismaClient } from '@prisma/client';
import type { TaskRepository } from '@org/tasks-api';

export class PrismaTaskRepository implements TaskRepository {
  constructor(private prisma: PrismaClient) {}
  
  async findById(id: string): Promise<Task | null> {
    const task = await this.prisma.task.findUnique({ where: { id } });
    return task ? this.mapToTask(task) : null;
  }

  private mapToTask(prismaTask: PrismaTask): Task {
    return {
      ...prismaTask,
      dueDate: prismaTask.dueDate ?? undefined,
      description: prismaTask.description ?? undefined,
    };
  }
}
```

---

## OpenAPI Generation

```typescript
// packages/tasks/api/src/openapi.ts
import { OpenAPIRegistry, OpenApiGeneratorV3 } from '@asteasolutions/zod-to-openapi';
import { TaskSchema, CreateTaskDtoSchema } from './schemas/task.schema';

const registry = new OpenAPIRegistry();

// Registrar schemas
registry.register('Task', TaskSchema);
registry.register('CreateTaskDto', CreateTaskDtoSchema);

// Registrar paths
registry.registerPath({
  method: 'get',
  path: '/api/v1/tasks',
  summary: 'List tasks',
  tags: ['Tasks'],
  request: { query: TaskFiltersSchema },
  responses: {
    200: {
      description: 'Paginated list of tasks',
      content: { 'application/json': { schema: PaginatedTasksSchema } },
    },
  },
});

const generator = new OpenApiGeneratorV3(registry.definitions);
export const tasksOpenApiSpec = generator.generateDocument({
  openapi: '3.0.0',
  info: { title: 'Tasks API', version: '1.0.0' },
});
```

---

## Naming Conventions

| Elemento | Convención | Ejemplo |
|----------|------------|---------|
| Archivos | kebab-case | `task-repository.ts` |
| Clases | PascalCase | `TasksService` |
| Interfaces | PascalCase (sin I) | `TaskRepository` |
| Funciones | camelCase | `createTask` |
| Constantes | SCREAMING_SNAKE_CASE | `DEFAULT_PAGE_SIZE` |
| Schemas Zod | PascalCase + Schema | `CreateTaskSchema` |
| Errores | PascalCase + Error | `TaskNotFoundError` |

### Exports (index.ts)
```typescript
// packages/tasks/api/src/index.ts
export { createTasksRouter } from './routes/tasks.routes';
export { TasksService } from './services/tasks.service';
export type { TaskRepository } from './ports/task-repository';
export * from './schemas/task.schema';
export * from './errors/task-errors';
export { tasksOpenApiSpec } from './openapi';
```

---

## Testing

### Stack
- **Framework**: Vitest
- **Mocking**: vitest mocks
- **HTTP testing**: supertest
- **E2E**: Playwright

### Estructura
```
packages/<module>/api/
├── src/
└── tests/
    ├── unit/
    │   └── tasks.service.test.ts
    ├── integration/
    │   └── tasks.routes.test.ts
    └── fixtures/
        └── tasks.fixtures.ts
```

### Ejemplo Test Unitario
```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TasksService } from '../src/services/tasks.service';
import { TaskNotFoundError } from '../src/errors/task-errors';

describe('TasksService', () => {
  let service: TasksService;
  let mockRepository: any;

  beforeEach(() => {
    mockRepository = {
      findById: vi.fn(),
      create: vi.fn(),
    };
    service = new TasksService(mockRepository);
  });

  it('should throw TaskNotFoundError when task does not exist', async () => {
    mockRepository.findById.mockResolvedValue(null);
    await expect(service.findById('non-existent')).rejects.toThrow(TaskNotFoundError);
  });

  it('should create a task with default values', async () => {
    const data = { title: 'Test Task', createdById: 'user-1' };
    mockRepository.create.mockResolvedValue({ id: '1', status: 'pending', priority: 'medium', ...data });

    const result = await service.create(data);

    expect(result.status).toBe('pending');
    expect(result.priority).toBe('medium');
  });
});
```

### Ejemplo Test de Integración
```typescript
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';

describe('Tasks Routes', () => {
  let app: Express;

  beforeAll(async () => {
    app = await createApp({ /* test config */ });
  });

  it('POST /tasks should create a task', async () => {
    const response = await request(app)
      .post('/api/v1/tasks')
      .send({ title: 'New Task' })
      .set('Authorization', `Bearer ${testToken}`);

    expect(response.status).toBe(201);
    expect(response.body.title).toBe('New Task');
  });

  it('POST /tasks should return 400 for invalid data', async () => {
    const response = await request(app)
      .post('/api/v1/tasks')
      .send({ title: '' }) // título vacío
      .set('Authorization', `Bearer ${testToken}`);

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_ERROR');
  });
});
```

---

## Base de Datos (Prisma)

### Fragmentos de Schema
```prisma
// packages/tasks/api/prisma/task.prisma
model Task {
  id          String       @id @default(cuid())
  title       String       @db.VarChar(200)
  description String?      @db.Text
  status      TaskStatus   @default(pending)
  priority    TaskPriority @default(medium)
  dueDate     DateTime?
  assigneeId  String?
  createdById String
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt
}

enum TaskStatus {
  pending
  in_progress
  completed
}

enum TaskPriority {
  low
  medium
  high
}
```

### Composición de Schemas
```bash
# Componer schema para cliente específico
pnpm db:compose:cliente-x

# Validar schema
npx prisma validate --schema apps/cliente-x/api/prisma/schema.prisma

# Generar cliente
npx prisma generate --schema apps/cliente-x/api/prisma/schema.prisma
```

---

## Seguridad

- **No hardcodear secretos** - usar variables de entorno
- **Validar SIEMPRE** las entradas con Zod antes de procesar
- **Sanitizar** datos antes de persistir
- **Usar prepared statements** via Prisma (automático)
- **Implementar rate limiting** en endpoints públicos
- **Incluir requestId** en logs para trazabilidad

---

## Variables de Entorno

```env
# Base de datos
DATABASE_URL="postgresql://user:pass@localhost:5432/db"

# Autenticación (Supabase)
SUPABASE_URL="https://xxx.supabase.co"
SUPABASE_ANON_KEY="eyJ..."
SUPABASE_SERVICE_KEY="eyJ..."

# Logging
LOG_LEVEL="info"              # trace, debug, info, warn, error
NODE_ENV="development"        # development, production, test

# Servicio
SERVICE_NAME="api"
PORT="3001"
```

---

## Turbo.json Pipeline

```json
{
  "pipeline": {
    "build": { "dependsOn": ["^build"], "outputs": ["dist/**"] },
    "dev": { "cache": false, "persistent": true },
    "lint": { "dependsOn": ["^build"] },
    "typecheck": { "dependsOn": ["^build"] },
    "test": { "dependsOn": ["^build"], "outputs": ["coverage/**"] },
    "clean": { "cache": false }
  }
}
```


---
---
---


# AGENTS.md - Frontend (React/TypeScript)

Este archivo guía a los agentes de IA (Claude, Copilot, Gemini, Codex, etc.) para trabajar correctamente con el frontend de la plataforma KameleonLabs.

---

## Descripción del Proyecto

Frontend modular basado en React 18 y TypeScript que consume módulos reutilizables del monorepo. Utiliza composición de componentes donde las apps cliente componen páginas a partir de componentes de módulos.

**Enfoque arquitectónico:** Componentes UI son bloques, las apps componen páginas (sin páginas completas en módulos)

---

## Módulos del Sistema

### Módulos de Dominio (Full) - con api/, client/, ui/
| Módulo | UI Package | Client Package |
|--------|-----------|----------------|
| `auth` | `@org/auth-ui` | `@org/auth-client` |
| `tasks` | `@org/tasks-ui` | `@org/tasks-client` |
| `projects` | `@org/projects-ui` | `@org/projects-client` |
| `contacts` | `@org/contacts-ui` | `@org/contacts-client` |
| `deals` | `@org/deals-ui` | `@org/deals-client` |
| `files` | `@org/files-ui` | `@org/files-client` |
| `notifications` | `@org/notifications-ui` | `@org/notifications-client` |

### Módulos de Infraestructura (Slim) - solo client/
| Módulo | Client Package |
|--------|----------------|
| `logs` | `@org/logs-client` |
| `audit` | `@org/audit-client` |
| `feature-flags` | `@org/feature-flags` |

---

## Estructura del Proyecto

```
kameleon-platform/
├── packages/
│   ├── ui-core/                    # @org/ui-core - Sistema de diseño
│   │   ├── src/
│   │   │   ├── theme/              # Tokens, ThemeProvider
│   │   │   ├── utils/              # cn(), helpers
│   │   │   └── components/         # Button, Input, Modal, etc.
│   │   └── package.json
│   │
│   ├── shared/
│   │   ├── api-client/             # @org/api-client - Cliente HTTP
│   │   ├── types/                  # @org/types - Tipos comunes
│   │   └── feature-flags/          # @org/feature-flags
│   │
│   ├── tasks/
│   │   ├── client/                 # @org/tasks-client
│   │   │   ├── src/
│   │   │   │   ├── api.ts          # Cliente HTTP tipado
│   │   │   │   ├── context.tsx     # React Context + Provider
│   │   │   │   ├── hooks.ts        # React Query hooks
│   │   │   │   ├── types.ts        # Re-export de tipos
│   │   │   │   └── index.ts
│   │   │   └── package.json
│   │   └── ui/                     # @org/tasks-ui
│   │       ├── src/
│   │       │   ├── components/     # Componentes React
│   │       │   ├── skeletons/      # Loading states
│   │       │   ├── i18n/           # Traducciones
│   │       │   ├── context/        # I18n context
│   │       │   └── index.ts
│   │       └── package.json
│   │
│   └── ...
│
└── apps/
    └── cliente-x/
        └── web/
            ├── src/
            │   ├── pages/          # Páginas específicas del cliente
            │   ├── layouts/        # Layouts de la app
            │   ├── providers/      # Configuración de providers
            │   ├── theme/          # Overrides de tema
            │   └── main.tsx
            └── package.json
```

---

## Comandos de Setup

```bash
# Instalar dependencias (desde raíz del monorepo)
pnpm install

# Para desarrollo de una app específica
cd apps/cliente-x/web
pnpm dev
```

## Comandos de Desarrollo

```bash
# Servidor de desarrollo (todo el monorepo)
pnpm dev

# Solo frontend de un cliente
pnpm --filter @org/cliente-x-web dev

# Build
pnpm build

# Linting
pnpm lint

# Type checking
pnpm typecheck

# Formatear código
pnpm format

# Limpiar builds
pnpm clean
```

## Comandos de Testing

```bash
# Correr todos los tests
pnpm test

# Tests de un paquete específico
pnpm --filter @org/tasks-ui test

# Tests con coverage
pnpm test -- --coverage

# Tests en modo watch
pnpm test -- --watch

# Tests E2E (Playwright)
pnpm --filter @org/cliente-x-web e2e
```

---

## Paquetes Compartidos (@org/*)

### @org/ui-core - Sistema de Diseño
```typescript
// Exports principales
export * from './theme';      // tokens, ThemeProvider
export * from './utils';      // cn()
export * from './components'; // Button, Input, Modal, etc.
```

### @org/api-client - Cliente HTTP
```typescript
export * from './fetch-client';  // createFetchClient
export * from './api-error';     // ApiError
export * from './retry';         // withRetry, RetryConfig
```

### @org/types - Tipos Comunes
```typescript
export type UserId = string;
export type EntityId = string;
export interface PaginatedResponse<T> { data: T[]; pagination: {...}; }
export interface Timestamps { createdAt: Date; updatedAt: Date; }
```

---

## Estilo de Código y Convenciones

### TypeScript
- **Modo estricto habilitado** (`strict: true`)
- Tipar props de componentes explícitamente
- Preferir `interface` para props de componentes
- Usar `React.FC` solo si necesitas children implícitos

### Componentes Funcionales
```typescript
interface TaskCardProps {
  task: Task;
  onClick?: () => void;
  onStatusChange?: (status: TaskStatus) => void;
  className?: string;
}

export function TaskCard({ task, onClick, onStatusChange, className }: TaskCardProps) {
  // Componentes sin FC, destructuring de props
}

TaskCard.displayName = 'TaskCard'; // Para debugging en React DevTools
```

### Hooks Personalizados
```typescript
// Prefijo "use" obligatorio
export function useTask(id: string) {
  return useQuery({
    queryKey: ['task', id],
    queryFn: () => taskApi.getById(id),
    enabled: !!id, // Solo ejecutar si hay ID
  });
}
```

### Manejo de Estado
| Tipo de Estado | Solución |
|----------------|----------|
| Server state | TanStack Query (React Query) |
| Client state local | useState, useReducer |
| State compartido | Context API (auth, theme, i18n) |
| Formularios | useState + Zod validation |

---

## Estructura de Paquetes

### Client Package (@org/tasks-client)
```
packages/tasks/client/src/
├── api.ts          # Cliente HTTP tipado
├── context.tsx     # React Context + Provider
├── hooks.ts        # React Query hooks
├── types.ts        # Re-export de tipos
└── index.ts        # Exports públicos
```

#### api.ts - Cliente HTTP
```typescript
import { createFetchClient, type FetchClient } from '@org/api-client';
import type { Task, CreateTaskDto, UpdateTaskDto, TaskFilters } from './types';
import type { PaginatedResponse } from '@org/types';

export function createTaskApi(client: FetchClient) {
  return {
    getAll: (filters?: TaskFilters) =>
      client.get<PaginatedResponse<Task>>('/tasks', { params: filters }),
    
    getById: (id: string) =>
      client.get<Task>(`/tasks/${id}`),
    
    create: (data: CreateTaskDto) =>
      client.post<Task>('/tasks', data),
    
    update: (id: string, data: UpdateTaskDto) =>
      client.patch<Task>(`/tasks/${id}`, data),
    
    delete: (id: string) =>
      client.delete<void>(`/tasks/${id}`),
  };
}

export type TaskApi = ReturnType<typeof createTaskApi>;
```

#### hooks.ts - React Query Hooks
```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTasksContext } from './context';
import type { TaskFilters, CreateTaskDto, UpdateTaskDto } from './types';

// Query keys centralizados
export const taskKeys = {
  all: ['tasks'] as const,
  lists: () => [...taskKeys.all, 'list'] as const,
  list: (filters: TaskFilters) => [...taskKeys.lists(), filters] as const,
  details: () => [...taskKeys.all, 'detail'] as const,
  detail: (id: string) => [...taskKeys.details(), id] as const,
};

export function useTasks(filters?: TaskFilters) {
  const { api } = useTasksContext();
  
  return useQuery({
    queryKey: taskKeys.list(filters ?? {}),
    queryFn: () => api.getAll(filters),
  });
}

export function useTask(id: string) {
  const { api } = useTasksContext();
  
  return useQuery({
    queryKey: taskKeys.detail(id),
    queryFn: () => api.getById(id),
    enabled: !!id,
  });
}

export function useCreateTask() {
  const { api } = useTasksContext();
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: CreateTaskDto) => api.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
    },
  });
}

export function useUpdateTask() {
  const { api } = useTasksContext();
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateTaskDto }) =>
      api.update(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: taskKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
    },
  });
}

export function useDeleteTask() {
  const { api } = useTasksContext();
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => api.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
    },
  });
}
```

#### context.tsx - Provider
```typescript
import { createContext, useContext, useMemo, ReactNode } from 'react';
import { createFetchClient } from '@org/api-client';
import { createTaskApi, TaskApi } from './api';

interface TasksContextValue {
  api: TaskApi;
}

const TasksContext = createContext<TasksContextValue | null>(null);

interface TasksProviderProps {
  children: ReactNode;
  baseUrl: string;
  getToken: () => Promise<string>;
  onUnauthorized?: () => void;
}

export function TasksProvider({
  children,
  baseUrl,
  getToken,
  onUnauthorized,
}: TasksProviderProps) {
  const api = useMemo(() => {
    const client = createFetchClient({
      baseUrl,
      getToken,
      onUnauthorized,
      retry: {
        maxRetries: 3,
        baseDelay: 1000,
        maxDelay: 5000,
      },
    });
    return createTaskApi(client);
  }, [baseUrl, getToken, onUnauthorized]);

  return (
    <TasksContext.Provider value={{ api }}>
      {children}
    </TasksContext.Provider>
  );
}

export function useTasksContext() {
  const context = useContext(TasksContext);
  if (!context) {
    throw new Error('useTasksContext must be used within a TasksProvider');
  }
  return context;
}
```

### UI Package (@org/tasks-ui)
```
packages/tasks/ui/src/
├── components/
│   ├── TaskCard.tsx
│   ├── TaskList.tsx
│   ├── TaskFilters.tsx
│   ├── TaskForm.tsx
│   └── index.ts
├── skeletons/
│   ├── TaskCardSkeleton.tsx
│   └── TaskListSkeleton.tsx
├── i18n/
│   ├── types.ts
│   ├── es.ts
│   ├── en.ts
│   └── index.ts
├── context/
│   └── TasksI18nContext.tsx
└── index.ts
```

---

## Patrones de Código

### Uso de Design Tokens
```typescript
import { cn } from '@org/ui-core';

// Tokens via CSS variables - permite override por cliente
<button
  className={cn(
    'bg-[var(--color-primary)]',
    'text-[var(--color-text-inverse)]',
    'hover:bg-[var(--color-primary-hover)]',
    'rounded-[var(--radius-md)]',
    'transition-[var(--transition-fast)]'
  )}
>
  Click me
</button>
```

### ThemeProvider con Overrides
```typescript
import { ThemeProvider } from '@org/ui-core';

function App() {
  return (
    <ThemeProvider
      overrides={{
        colors: {
          primary: '#8b5cf6',      // Violeta en lugar de azul
          primaryHover: '#7c3aed',
        },
        radius: {
          md: '0.5rem',           // Bordes más redondeados
        },
      }}
    >
      <MyApp />
    </ThemeProvider>
  );
}
```

### API Client con Retry y Auth
```typescript
import { createFetchClient, ApiError } from '@org/api-client';

const client = createFetchClient({
  baseUrl: import.meta.env.VITE_API_URL,
  getToken: async () => {
    const session = await supabase.auth.getSession();
    return session.data.session?.access_token ?? '';
  },
  timeout: 30000,
  retry: {
    maxRetries: 3,
    baseDelay: 1000,
    maxDelay: 5000,
    retryableStatuses: [408, 429, 500, 502, 503, 504],
  },
  onUnauthorized: () => {
    // Redirigir a login o refrescar token
    window.location.href = '/login';
  },
});
```

### Internacionalización (i18n)
```typescript
// packages/tasks/ui/src/i18n/types.ts
export interface TasksTranslations {
  common: { loading: string; error: string; retry: string; };
  status: { pending: string; in_progress: string; completed: string; };
  priority: { low: string; medium: string; high: string; };
  list: { empty: { title: string; description: string; }; };
  form: { title: { label: string; required: string; }; };
}

// packages/tasks/ui/src/i18n/es.ts
export const es: TasksTranslations = {
  status: {
    pending: 'Pendiente',
    in_progress: 'En progreso',
    completed: 'Completada',
  },
  // ...
};

// Usar en componentes
import { useTasksI18n } from '../context';

function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const t = useTasksI18n();
  return <Badge>{t.status[status]}</Badge>;
}
```

### Feature Flags
```typescript
import { useFeatureFlag, FeatureFlagsProvider } from '@org/feature-flags';

// En el provider
<FeatureFlagsProvider initialFlags={{ 'tasks.kanban-view': true }}>
  <App />
</FeatureFlagsProvider>

// En componentes
function TaskView() {
  const kanbanEnabled = useFeatureFlag('tasks.kanban-view');
  return kanbanEnabled ? <KanbanBoard /> : <TaskList />;
}
```

### Validación de Formularios con Zod
```typescript
import { z } from 'zod';
import { useState } from 'react';

const CreateTaskSchema = z.object({
  title: z.string().min(1, 'El título es obligatorio').max(200),
  description: z.string().max(2000).optional(),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
});

type CreateTaskForm = z.infer<typeof CreateTaskSchema>;

function TaskForm({ onSubmit }: { onSubmit: (data: CreateTaskForm) => void }) {
  const [formData, setFormData] = useState<Partial<CreateTaskForm>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = CreateTaskSchema.safeParse(formData);
    
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach(issue => {
        fieldErrors[issue.path[0]] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    onSubmit(result.data);
  };

  return (
    <form onSubmit={handleSubmit}>
      <Input
        value={formData.title ?? ''}
        onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
        error={errors.title}
      />
      {/* ... */}
    </form>
  );
}
```

---

## Naming Conventions

| Elemento | Convención | Ejemplo |
|----------|------------|---------|
| Componentes | PascalCase | `TaskCard.tsx` |
| Hooks | camelCase + `use` | `useTasks.ts` |
| Utilities | camelCase/kebab-case | `cn.ts` |
| Context | PascalCase + Context | `TasksI18nContext.tsx` |
| Props | PascalCase + Props | `TaskCardProps` |
| Query Keys | camelCase + Keys | `taskKeys` |

### Exports (index.ts)
```typescript
// packages/tasks/ui/src/index.ts
export * from './components';
export * from './skeletons';
export * from './context';
export { es, en } from './i18n';
export type { TasksTranslations } from './i18n';
```

---

## Composición en Apps Cliente

Las apps cliente **componen páginas** a partir de componentes de módulos:

```typescript
// apps/cliente-x/web/src/pages/TasksPage.tsx
import { useState, Suspense } from 'react';
import { TaskList, TaskFilters, TaskForm, TaskListSkeleton } from '@org/tasks-ui';
import { useTasks, useCreateTask } from '@org/tasks-client';
import { Button, Modal } from '@org/ui-core';
import { MainLayout } from '../layouts/MainLayout';
import { ErrorBoundary } from '../components/ErrorBoundary';

export function TasksPage() {
  const [filters, setFilters] = useState<TaskFilters>({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const { data, isLoading, error, refetch } = useTasks(filters);
  const createTask = useCreateTask();

  const handleCreate = async (data: CreateTaskDto) => {
    await createTask.mutateAsync(data);
    setIsModalOpen(false);
  };

  return (
    <MainLayout title="Tareas">
      <div className="mb-6 flex justify-between items-center">
        <TaskFilters filters={filters} onChange={setFilters} />
        <Button onClick={() => setIsModalOpen(true)}>Nueva Tarea</Button>
      </div>

      <ErrorBoundary fallback={<TaskListError onRetry={refetch} />}>
        <Suspense fallback={<TaskListSkeleton count={5} />}>
          <TaskList
            tasks={data?.data ?? []}
            loading={isLoading}
            error={error}
            onRetry={refetch}
          />
        </Suspense>
      </ErrorBoundary>

      <Modal 
        open={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title="Nueva Tarea"
      >
        <TaskForm 
          onSubmit={handleCreate} 
          loading={createTask.isPending}
          onCancel={() => setIsModalOpen(false)} 
        />
      </Modal>
    </MainLayout>
  );
}
```

### Configuración de Providers
```typescript
// apps/cliente-x/web/src/providers/AppProviders.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@org/ui-core';
import { TasksProvider } from '@org/tasks-client';
import { AuthProvider, useAuth } from '@org/auth-client';
import { FeatureFlagsProvider } from '@org/feature-flags';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutos
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
});

function ModuleProviders({ children }: { children: React.ReactNode }) {
  const { getToken, signOut } = useAuth();
  
  return (
    <TasksProvider
      baseUrl={import.meta.env.VITE_API_URL}
      getToken={getToken}
      onUnauthorized={signOut}
    >
      {children}
    </TasksProvider>
  );
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider overrides={clientTheme}>
        <FeatureFlagsProvider initialFlags={clientFlags}>
          <AuthProvider>
            <ModuleProviders>
              {children}
            </ModuleProviders>
          </AuthProvider>
        </FeatureFlagsProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
```

---

## Testing

### Stack
- **Framework**: Vitest
- **Testing Library**: @testing-library/react
- **User Events**: @testing-library/user-event
- **E2E**: Playwright

### Estructura
```
packages/<module>/ui/
├── src/
└── tests/
    ├── components/
    │   └── TaskCard.test.tsx
    ├── hooks/
    │   └── useTasks.test.tsx
    ├── setup.ts
    └── test-utils.tsx
```

### Test Wrapper con Providers
```typescript
// tests/test-utils.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@org/ui-core';
import { TasksI18nProvider, es } from '@org/tasks-ui';
import { render, RenderOptions } from '@testing-library/react';

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 0 },
      mutations: { retry: false },
    },
  });
}

export function TestProviders({ children }: { children: React.ReactNode }) {
  const queryClient = createTestQueryClient();
  
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TasksI18nProvider translations={es}>
          {children}
        </TasksI18nProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export function renderWithProviders(
  ui: React.ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) {
  return render(ui, { wrapper: TestProviders, ...options });
}
```

### Ejemplo Test de Componente
```typescript
import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TaskCard } from '../src/components/TaskCard';
import { renderWithProviders } from './test-utils';

describe('TaskCard', () => {
  const mockTask = {
    id: '1',
    title: 'Test Task',
    status: 'pending' as const,
    priority: 'medium' as const,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdById: 'user-1',
  };

  it('renders task title', () => {
    renderWithProviders(<TaskCard task={mockTask} />);
    expect(screen.getByText('Test Task')).toBeInTheDocument();
  });

  it('calls onClick when card is clicked', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    
    renderWithProviders(<TaskCard task={mockTask} onClick={onClick} />);
    await user.click(screen.getByText('Test Task'));
    
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('displays correct status badge', () => {
    renderWithProviders(<TaskCard task={mockTask} />);
    expect(screen.getByText('Pendiente')).toBeInTheDocument();
  });
});
```

### Ejemplo Test de Hook
```typescript
import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useTasks } from '../src/hooks';
import { TestProviders } from './test-utils';

// Mock del API
vi.mock('../src/context', () => ({
  useTasksContext: () => ({
    api: {
      getAll: vi.fn().mockResolvedValue({
        data: [{ id: '1', title: 'Task 1' }],
        pagination: { total: 1, page: 1 },
      }),
    },
  }),
}));

describe('useTasks', () => {
  it('should fetch tasks successfully', async () => {
    const { result } = renderHook(() => useTasks(), {
      wrapper: TestProviders,
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data?.data).toHaveLength(1);
  });
});
```

---

## Styling

### Stack
| Herramienta | Propósito |
|-------------|-----------|
| Tailwind CSS | Utilidades de estilo |
| CSS Variables | Design tokens customizables |
| tailwind-merge + clsx | Merge de clases con `cn()` |

### Tokens CSS Disponibles
```typescript
const tokens = {
  colors: {
    primary: 'var(--color-primary, #2563eb)',
    primaryHover: 'var(--color-primary-hover, #1d4ed8)',
    primaryLight: 'var(--color-primary-light, #dbeafe)',
    background: 'var(--color-background, #ffffff)',
    backgroundSecondary: 'var(--color-background-secondary, #f9fafb)',
    text: 'var(--color-text, #111827)',
    textSecondary: 'var(--color-text-secondary, #4b5563)',
    textMuted: 'var(--color-text-muted, #9ca3af)',
    border: 'var(--color-border, #e5e7eb)',
    success: 'var(--color-success, #10b981)',
    warning: 'var(--color-warning, #f59e0b)',
    error: 'var(--color-error, #ef4444)',
  },
  spacing: { xs: '0.25rem', sm: '0.5rem', md: '1rem', lg: '1.5rem', xl: '2rem' },
  radius: { sm: '0.25rem', md: '0.375rem', lg: '0.5rem', full: '9999px' },
  fontSize: { xs: '0.75rem', sm: '0.875rem', base: '1rem', lg: '1.125rem' },
  shadow: { sm: '...', md: '...', lg: '...' },
  transition: { fast: '150ms ease', normal: '200ms ease', slow: '300ms ease' },
};
```

---

## Manejo de Errores

### ApiError en llamadas HTTP
```typescript
import { ApiError } from '@org/api-client';

try {
  await taskApi.create(data);
} catch (error) {
  if (ApiError.isApiError(error)) {
    if (ApiError.isValidationError(error)) {
      // Mostrar errores de campo
      setFieldErrors(error.details);
    } else if (ApiError.isUnauthorized(error)) {
      // Redirigir a login
      navigate('/login');
    } else if (ApiError.isForbidden(error)) {
      // Mostrar error de permisos
      toast.error('No tienes permisos para esta acción');
    } else if (ApiError.isNotFound(error)) {
      // Recurso no encontrado
      navigate('/404');
    } else {
      // Error genérico
      toast.error(error.message);
    }
  }
}
```

### Con React Query
```typescript
const { data, error, isError, refetch } = useTasks();

if (isError) {
  return (
    <EmptyState
      icon={<ErrorIcon />}
      title="Error cargando tareas"
      description={error.message}
      action={<Button onClick={() => refetch()}>Reintentar</Button>}
    />
  );
}
```

### Error Boundary
```typescript
import { Component, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback: ReactNode | ((error: Error) => ReactNode);
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, { error: Error | null }> {
  state = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return typeof this.props.fallback === 'function'
        ? this.props.fallback(this.state.error)
        : this.props.fallback;
    }
    return this.props.children;
  }
}
```

---

## Performance

| Técnica | Uso |
|---------|-----|
| Lazy loading | Rutas pesadas con `React.lazy()` |
| Memoización | `useMemo`/`useCallback` solo cuando necesario |
| Skeleton states | Durante loading de datos |
| Optimistic updates | Con React Query mutations |
| Code splitting | Por módulo automático |

```typescript
// Lazy loading de páginas
import { lazy, Suspense } from 'react';

const TasksPage = lazy(() => import('./pages/TasksPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));

function Router() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Routes>
        <Route path="/tasks" element={<TasksPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
      </Routes>
    </Suspense>
  );
}
```

---

## Accesibilidad (a11y)

- Usar elementos HTML semánticos (`<button>`, `<nav>`, `<main>`)
- Incluir `aria-label` en elementos interactivos sin texto visible
- Asegurar contraste de colores suficiente (WCAG AA)
- Soportar navegación por teclado
- Usar `role` y `aria-*` atributos cuando sea necesario

```typescript
<Modal
  open={isOpen}
  onClose={onClose}
  title="Nueva Tarea"
  role="dialog"
  aria-modal="true"
  aria-labelledby="modal-title"
  closeOnEscape
  closeOnOverlayClick
>
```

---

## Variables de Entorno

```env
# API
VITE_API_URL="http://localhost:3001/api/v1"

# Supabase (Auth)
VITE_SUPABASE_URL="https://xxx.supabase.co"
VITE_SUPABASE_ANON_KEY="eyJ..."

# Feature Flags (opcional)
VITE_ENABLE_DARK_MODE="true"
VITE_ENABLE_KANBAN="false"
```

---

## Dependencias Principales

| Paquete | Propósito |
|---------|-----------|
| React 18 | UI framework |
| TypeScript | Tipado estático |
| TanStack Query | Server state management |
| React Router | Routing |
| Tailwind CSS | Styling utilities |
| Zod | Validación client-side |
| clsx + tailwind-merge | Utility para clases CSS |

---

## Principios Arquitectónicos

1. **Composición sobre herencia**: Los componentes UI son bloques, las apps componen páginas
2. **No páginas completas en módulos**: Los módulos proveen componentes y hooks, no páginas
3. **Tematización vía CSS Variables**: Permite override sin rebuild
4. **i18n por módulo**: Cada módulo define sus traducciones, las apps pueden override
5. **Feature flags para features experimentales**: Usar `@org/feature-flags`
6. **Query keys estructurados**: Usar factory pattern para query keys

---

## CI/CD

### Pipeline CI (GitHub Actions)
1. `pnpm lint` - ESLint
2. `pnpm typecheck` - TypeScript
3. `pnpm test` - Vitest + Testing Library
4. `pnpm build` - Build de producción
5. E2E tests con Playwright (opcional)

---

## Recursos

- [Documento de Arquitectura](../../../kameleon-platform-architecture.md)
- [TanStack Query Docs](https://tanstack.com/query/latest)
- [Tailwind CSS Docs](https://tailwindcss.com/docs)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [Playwright Docs](https://playwright.dev/docs/intro)
- [Zod Docs](https://zod.dev)


---

## Dependencias Principales

| Paquete | Propósito |
|---------|-----------|
| Express | Framework HTTP |
| Prisma | ORM y migraciones |
| Zod | Validación de schemas |
| Pino | Logging estructurado |
| @asteasolutions/zod-to-openapi | Generación OpenAPI |

---

## Principios Arquitectónicos

1. **Inversión de dependencias**: Los módulos definen puertos (interfaces), las apps proveen adaptadores
2. **Error handling centralizado**: Usar `DomainError` y derivados, el middleware los maneja automáticamente
3. **Tipos como contrato**: Zod es la fuente de verdad, genera tipos TS y OpenAPI
4. **Fail-fast en dev, fail-safe en prod**: Validación estricta en desarrollo, graceful degradation en producción
5. **Request ID en todo**: Cada request lleva ID único para trazabilidad

---

## CI/CD

### Pipeline CI (GitHub Actions)
1. `pnpm lint` - ESLint
2. `pnpm typecheck` - TypeScript
3. `pnpm test` - Vitest
4. `pnpm db:compose:cliente-x` - Componer schema
5. `npx prisma validate` - Validar schema
6. `pnpm build` - Build de producción

### Release con Changesets
```bash
# Crear changeset
pnpm changeset

# Aplicar versiones
pnpm version-packages

# Publicar
pnpm release
```

---

## Recursos

- [Documento de Arquitectura](../../../kameleon-platform-architecture.md)
- [Prisma Docs](https://www.prisma.io/docs)
- [Zod Docs](https://zod.dev)
- [Turborepo Docs](https://turbo.build/repo/docs)
- [zod-to-openapi](https://github.com/asteasolutions/zod-to-openapi)
