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
