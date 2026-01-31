# Procedimiento 3: Crear Aplicación para Cliente

## Información del Procedimiento

| Campo | Valor |
|-------|-------|
| **Versión** | 1.0 |
| **Última actualización** | Diciembre 2024 |
| **Tiempo estimado** | 1-2 días (app básica con módulos) |
| **Responsable** | Lead Developer del proyecto |
| **Prerequisitos** | Repositorio configurado, módulos disponibles |

---

## Índice

1. [Análisis Previo](#1-análisis-previo)
2. [Crear Estructura de la App](#2-crear-estructura-de-la-app)
3. [Configurar Backend (API)](#3-configurar-backend-api)
4. [Configurar Frontend (Web)](#4-configurar-frontend-web)
5. [Implementar Schema Prisma](#5-implementar-schema-prisma)
6. [Implementar Adaptadores](#6-implementar-adaptadores)
7. [Integrar Módulos](#7-integrar-módulos)
8. [Variables de Entorno](#8-variables-de-entorno)
9. [Scripts y Comandos](#9-scripts-y-comandos)
10. [Despliegue](#10-despliegue)
11. [Checklist de Lanzamiento](#11-checklist-de-lanzamiento)

---

## 1. Análisis Previo

### 1.1 Información del Cliente

Antes de empezar, documentar:

| Campo | Valor |
|-------|-------|
| **Nombre del cliente** | _______________ |
| **Código interno** | (ej: `acme`, `cliente-x`) |
| **Fecha de inicio** | _______________ |
| **Fecha estimada entrega** | _______________ |
| **Responsable técnico** | _______________ |

### 1.2 Módulos Requeridos

Marcar los módulos que usará la app:

```
[ ] auth        - Autenticación y usuarios
[ ] tasks       - Gestión de tareas
[ ] projects    - Gestión de proyectos
[ ] contacts    - Contactos/CRM
[ ] deals       - Pipeline de ventas
[ ] files       - Gestión de archivos
[ ] notifications - Notificaciones
[ ] logs        - Logging y auditoría
[ ] config      - Configuración dinámica
```

### 1.3 Personalizaciones Requeridas

Documentar qué necesita ser diferente del módulo estándar:

| Módulo | Personalización | Prioridad |
|--------|-----------------|-----------|
| | | |

### 1.4 Infraestructura

| Servicio | Proveedor | Notas |
|----------|-----------|-------|
| Base de datos | Supabase / PlanetScale / ... | |
| Auth | Supabase Auth / Auth0 / ... | |
| Storage | Supabase Storage / S3 / ... | |
| Hosting API | Railway / Render / ... | |
| Hosting Web | Vercel / Netlify / ... | |
| Dominio | | |

---

## 2. Crear Estructura de la App

### 2.1 Definir Nombre de la App

```bash
# Usar código interno del cliente, en kebab-case
APP_NAME="cliente-x"
```

### 2.2 Crear Directorios

```bash
APP_NAME="cliente-x"

# Crear estructura
mkdir -p apps/${APP_NAME}/{api,web}/src

# Backend
mkdir -p apps/${APP_NAME}/api/src/{adapters,config,middleware,routes}
mkdir -p apps/${APP_NAME}/api/prisma

# Frontend
mkdir -p apps/${APP_NAME}/web/src/{components,hooks,pages,providers,styles,utils}
mkdir -p apps/${APP_NAME}/web/public

# Verificar
tree apps/${APP_NAME} -L 3
```

Estructura esperada:
```
apps/cliente-x/
├── api/
│   ├── prisma/
│   └── src/
│       ├── adapters/      # Implementaciones de puertos
│       ├── config/        # Configuración de la app
│       ├── middleware/    # Middleware custom
│       └── routes/        # Rutas custom (si hay)
└── web/
    ├── public/
    └── src/
        ├── components/    # Componentes custom
        ├── hooks/         # Hooks custom
        ├── pages/         # Páginas de la app
        ├── providers/     # Provider setup
        ├── styles/        # Estilos globales
        └── utils/         # Utilidades
```

---

## 3. Configurar Backend (API)

### 3.1 package.json del API

```bash
APP_NAME="cliente-x"

cat > apps/${APP_NAME}/api/package.json << EOF
{
  "name": "@app/${APP_NAME}-api",
  "version": "0.1.0",
  "private": true,
  "description": "Backend API for ${APP_NAME}",
  "main": "dist/index.js",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsup src/index.ts --format cjs --clean",
    "start": "node dist/index.js",
    "lint": "eslint src/",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "clean": "rm -rf dist .turbo",
    "db:generate": "prisma generate",
    "db:push": "prisma db push",
    "db:migrate": "prisma migrate dev",
    "db:migrate:deploy": "prisma migrate deploy",
    "db:studio": "prisma studio",
    "db:seed": "tsx prisma/seed.ts"
  },
  "dependencies": {
    "@org/types": "workspace:*",
    "@org/api-utils": "workspace:*",
    "@org/tasks-types": "workspace:*",
    "@org/tasks-api": "workspace:*",
    "@prisma/client": "^5.8.0",
    "@supabase/supabase-js": "^2.39.0",
    "cors": "^2.8.5",
    "dotenv": "^16.3.1",
    "express": "^4.18.2",
    "helmet": "^7.1.0",
    "pino-http": "^9.0.0"
  },
  "devDependencies": {
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "pino-pretty": "^10.3.1",
    "prisma": "^5.8.0",
    "tsup": "^8.0.1",
    "tsx": "^4.7.0",
    "typescript": "^5.3.3",
    "vitest": "^1.2.0"
  }
}
EOF
```

### 3.2 tsconfig.json del API

```bash
cat > apps/${APP_NAME}/api/tsconfig.json << 'EOF'
{
  "extends": "../../../tsconfig.node.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src/**/*", "prisma/seed.ts"],
  "exclude": ["node_modules", "dist"]
}
EOF
```

### 3.3 Archivo Principal (src/index.ts)

```typescript
// apps/cliente-x/api/src/index.ts

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import { errorMiddleware, requestIdMiddleware, logger } from '@org/api-utils';

import { config } from './config';
import { setupRoutes } from './routes';

async function main() {
  const app = express();

  // === Middleware Global ===
  
  // Seguridad
  app.use(helmet());
  
  // CORS
  app.use(cors({
    origin: config.corsOrigins,
    credentials: true,
  }));
  
  // Request ID
  app.use(requestIdMiddleware);
  
  // Logging HTTP
  app.use(pinoHttp({
    logger,
    customLogLevel: (req, res, err) => {
      if (res.statusCode >= 500 || err) return 'error';
      if (res.statusCode >= 400) return 'warn';
      return 'info';
    },
  }));
  
  // Body parsing
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // === Health Check ===
  app.get('/health', (_req, res) => {
    res.json({ 
      status: 'ok', 
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version,
    });
  });

  // === Routes ===
  await setupRoutes(app);

  // === Error Handler (siempre al final) ===
  app.use(errorMiddleware);

  // === Start Server ===
  const port = config.port;
  
  app.listen(port, () => {
    logger.info({ port, env: config.env }, `🚀 Server started`);
  });
}

main().catch((err) => {
  logger.fatal(err, 'Failed to start server');
  process.exit(1);
});
```

### 3.4 Configuración (src/config/index.ts)

```typescript
// apps/cliente-x/api/src/config/index.ts

import { z } from 'zod';

const envSchema = z.object({
  // Server
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3001),
  
  // CORS
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  
  // Database
  DATABASE_URL: z.string().url(),
  
  // Supabase
  SUPABASE_URL: z.string().url(),
  SUPABASE_ANON_KEY: z.string(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  
  // JWT (si no usas Supabase Auth)
  JWT_SECRET: z.string().optional(),
  
  // Logging
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
});

const env = envSchema.parse(process.env);

export const config = {
  env: env.NODE_ENV,
  isProduction: env.NODE_ENV === 'production',
  isDevelopment: env.NODE_ENV === 'development',
  isTest: env.NODE_ENV === 'test',
  
  port: env.PORT,
  
  corsOrigins: env.CORS_ORIGINS.split(',').map(s => s.trim()),
  
  database: {
    url: env.DATABASE_URL,
  },
  
  supabase: {
    url: env.SUPABASE_URL,
    anonKey: env.SUPABASE_ANON_KEY,
    serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
  },
  
  jwt: {
    secret: env.JWT_SECRET,
  },
  
  log: {
    level: env.LOG_LEVEL,
  },
} as const;

export type Config = typeof config;
```

### 3.5 Setup de Base de Datos (src/config/database.ts)

```typescript
// apps/cliente-x/api/src/config/database.ts

import { PrismaClient } from '@prisma/client';
import { logger } from '@org/api-utils';
import { config } from './index';

// Singleton de Prisma
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: config.isDevelopment
      ? [
          { emit: 'event', level: 'query' },
          { emit: 'stdout', level: 'error' },
          { emit: 'stdout', level: 'warn' },
        ]
      : ['error'],
  });

if (config.isDevelopment) {
  prisma.$on('query' as never, (e: { query: string; duration: number }) => {
    logger.debug({ query: e.query, duration: e.duration }, 'Prisma query');
  });
}

if (!config.isProduction) {
  globalForPrisma.prisma = prisma;
}

// Graceful shutdown
process.on('beforeExit', async () => {
  await prisma.$disconnect();
});
```

### 3.6 Setup de Supabase (src/config/supabase.ts)

```typescript
// apps/cliente-x/api/src/config/supabase.ts

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { config } from './index';

// Cliente para operaciones del usuario (usa anon key)
export const supabase = createClient(
  config.supabase.url,
  config.supabase.anonKey
);

// Cliente admin para operaciones privilegiadas
export const supabaseAdmin: SupabaseClient | null = config.supabase.serviceRoleKey
  ? createClient(config.supabase.url, config.supabase.serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : null;
```

---

## 4. Configurar Frontend (Web)

### 4.1 package.json del Web

```bash
APP_NAME="cliente-x"

cat > apps/${APP_NAME}/web/package.json << EOF
{
  "name": "@app/${APP_NAME}-web",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "lint": "eslint src/",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "clean": "rm -rf dist .turbo"
  },
  "dependencies": {
    "@org/types": "workspace:*",
    "@org/ui-core": "workspace:*",
    "@org/api-client": "workspace:*",
    "@org/tasks-types": "workspace:*",
    "@org/tasks-client": "workspace:*",
    "@org/tasks-ui": "workspace:*",
    "@supabase/supabase-js": "^2.39.0",
    "@tanstack/react-query": "^5.17.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.21.0"
  },
  "devDependencies": {
    "@testing-library/react": "^14.1.2",
    "@types/react": "^18.2.48",
    "@types/react-dom": "^18.2.18",
    "@vitejs/plugin-react": "^4.2.1",
    "autoprefixer": "^10.4.17",
    "postcss": "^8.4.33",
    "tailwindcss": "^3.4.1",
    "typescript": "^5.3.3",
    "vite": "^5.0.12",
    "vitest": "^1.2.0"
  }
}
EOF
```

### 4.2 tsconfig.json del Web

```bash
cat > apps/${APP_NAME}/web/tsconfig.json << 'EOF'
{
  "extends": "../../../tsconfig.react.json",
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
EOF
```

### 4.3 Vite Config

```bash
cat > apps/${APP_NAME}/web/vite.config.ts << 'EOF'
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  build: {
    sourcemap: true,
  },
});
EOF
```

### 4.4 Tailwind Config

```bash
cat > apps/${APP_NAME}/web/tailwind.config.js << 'EOF'
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
    // Incluir componentes de módulos
    '../../packages/**/ui/src/**/*.{js,ts,jsx,tsx}',
    '../../packages/ui-core/src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Colores del cliente (personalizables)
        primary: 'var(--color-primary)',
        secondary: 'var(--color-secondary)',
        background: 'var(--color-background)',
        foreground: 'var(--color-text)',
      },
    },
  },
  plugins: [],
};
EOF
```

```bash
cat > apps/${APP_NAME}/web/postcss.config.js << 'EOF'
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
EOF
```

### 4.5 Index HTML

```bash
cat > apps/${APP_NAME}/web/index.html << 'EOF'
<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Cliente X App</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
EOF
```

### 4.6 Main Entry Point

```typescript
// apps/cliente-x/web/src/main.tsx

import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './styles/globals.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

### 4.7 Estilos Globales

```css
/* apps/cliente-x/web/src/styles/globals.css */

@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  /* Colores del cliente - PERSONALIZAR */
  --color-primary: #2563eb;
  --color-primary-hover: #1d4ed8;
  --color-secondary: #64748b;
  
  --color-background: #ffffff;
  --color-background-subtle: #f8fafc;
  --color-background-muted: #f1f5f9;
  
  --color-text: #0f172a;
  --color-text-secondary: #475569;
  --color-text-muted: #94a3b8;
  --color-text-inverse: #ffffff;
  
  --color-border: #e2e8f0;
  --color-border-strong: #cbd5e1;
  
  --color-success: #22c55e;
  --color-warning: #f59e0b;
  --color-error: #ef4444;
  --color-info: #3b82f6;
  
  /* Spacing */
  --spacing-xs: 0.25rem;
  --spacing-sm: 0.5rem;
  --spacing-md: 1rem;
  --spacing-lg: 1.5rem;
  --spacing-xl: 2rem;
  
  /* Border Radius */
  --radius-sm: 0.25rem;
  --radius-md: 0.375rem;
  --radius-lg: 0.5rem;
  --radius-full: 9999px;
}

/* Dark mode (opcional) */
@media (prefers-color-scheme: dark) {
  :root {
    --color-background: #0f172a;
    --color-background-subtle: #1e293b;
    --color-background-muted: #334155;
    
    --color-text: #f8fafc;
    --color-text-secondary: #cbd5e1;
    --color-text-muted: #64748b;
    
    --color-border: #334155;
    --color-border-strong: #475569;
  }
}

/* Reset básico */
*,
*::before,
*::after {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto,
    'Helvetica Neue', Arial, sans-serif;
  background-color: var(--color-background);
  color: var(--color-text);
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
```

---

## 5. Implementar Schema Prisma

### 5.1 Schema Base

```prisma
// apps/cliente-x/api/prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ============================================
// USUARIOS Y AUTH
// ============================================

model User {
  id        String   @id @default(uuid()) @db.Uuid
  email     String   @unique
  name      String?
  avatarUrl String?  @map("avatar_url")
  role      UserRole @default(USER)
  isActive  Boolean  @default(true) @map("is_active")
  
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz
  updatedAt DateTime @updatedAt @map("updated_at") @db.Timestamptz
  
  // Relaciones
  tasksCreated  Task[] @relation("TaskCreatedBy")
  tasksAssigned Task[] @relation("TaskAssignee")
  
  @@map("users")
}

enum UserRole {
  ADMIN
  USER
  VIEWER
  
  @@map("user_role")
}

// ============================================
// TASKS MODULE
// ============================================

model Task {
  id          String       @id @default(uuid()) @db.Uuid
  title       String       @db.VarChar(200)
  description String?      @db.Text
  status      TaskStatus   @default(pending)
  priority    TaskPriority @default(medium)
  dueDate     DateTime?    @map("due_date") @db.Timestamptz
  completedAt DateTime?    @map("completed_at") @db.Timestamptz
  tags        String[]     @default([])
  
  // Foreign Keys
  assigneeId  String? @map("assignee_id") @db.Uuid
  createdById String  @map("created_by_id") @db.Uuid
  
  // Timestamps
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz
  updatedAt DateTime @updatedAt @map("updated_at") @db.Timestamptz
  
  // Relaciones
  assignee  User? @relation("TaskAssignee", fields: [assigneeId], references: [id], onDelete: SetNull)
  createdBy User  @relation("TaskCreatedBy", fields: [createdById], references: [id], onDelete: Cascade)
  
  // Índices
  @@index([status])
  @@index([priority])
  @@index([assigneeId])
  @@index([createdById])
  @@index([dueDate])
  
  @@map("tasks")
}

enum TaskStatus {
  pending
  in_progress
  completed
  cancelled
  
  @@map("task_status")
}

enum TaskPriority {
  low
  medium
  high
  urgent
  
  @@map("task_priority")
}

// ============================================
// AGREGAR MÁS MÓDULOS AQUÍ
// ============================================

// Ejemplo: Projects
// model Project {
//   id          String   @id @default(uuid()) @db.Uuid
//   name        String
//   description String?
//   ...
// }
```

### 5.2 Seed Data

```typescript
// apps/cliente-x/api/prisma/seed.ts

import { PrismaClient, UserRole, TaskStatus, TaskPriority } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Limpiar datos existentes (solo en desarrollo)
  if (process.env.NODE_ENV !== 'production') {
    await prisma.task.deleteMany();
    await prisma.user.deleteMany();
  }

  // Crear usuarios de prueba
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@example.com',
      name: 'Admin User',
      role: UserRole.ADMIN,
    },
  });

  const regularUser = await prisma.user.create({
    data: {
      email: 'user@example.com',
      name: 'Regular User',
      role: UserRole.USER,
    },
  });

  console.log('✅ Created users:', { adminUser: adminUser.email, regularUser: regularUser.email });

  // Crear tareas de ejemplo
  const tasks = await prisma.task.createMany({
    data: [
      {
        title: 'Configurar proyecto inicial',
        description: 'Setup del monorepo y configuración base',
        status: TaskStatus.completed,
        priority: TaskPriority.high,
        createdById: adminUser.id,
        assigneeId: regularUser.id,
        tags: ['setup', 'infrastructure'],
      },
      {
        title: 'Implementar autenticación',
        description: 'Integrar Supabase Auth',
        status: TaskStatus.in_progress,
        priority: TaskPriority.high,
        createdById: adminUser.id,
        assigneeId: regularUser.id,
        tags: ['auth', 'security'],
      },
      {
        title: 'Diseñar dashboard',
        description: 'Crear mockups del dashboard principal',
        status: TaskStatus.pending,
        priority: TaskPriority.medium,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 días
        createdById: adminUser.id,
        tags: ['design', 'ui'],
      },
      {
        title: 'Escribir documentación',
        description: 'Documentar APIs y componentes',
        status: TaskStatus.pending,
        priority: TaskPriority.low,
        createdById: regularUser.id,
        tags: ['docs'],
      },
    ],
  });

  console.log('✅ Created tasks:', tasks.count);

  console.log('🌱 Seeding complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

### 5.3 Comandos de Base de Datos

```bash
# Generar cliente Prisma
cd apps/${APP_NAME}/api
pnpm db:generate

# Push schema a la base de datos (desarrollo)
pnpm db:push

# Crear migración (producción)
pnpm db:migrate

# Ejecutar seed
pnpm db:seed

# Abrir Prisma Studio
pnpm db:studio
```

---

## 6. Implementar Adaptadores

Los adaptadores implementan los puertos (interfaces) definidos en los módulos.

### 6.1 Adaptador de Repositorio de Tasks

```typescript
// apps/cliente-x/api/src/adapters/prisma-task-repository.ts

import type { PrismaClient, Prisma } from '@prisma/client';
import type { PaginatedResponse } from '@org/types';
import type {
  Task,
  TaskWithRelations,
  CreateTaskDto,
  UpdateTaskDto,
  TaskFilters,
} from '@org/tasks-types';
import type { TaskRepository } from '@org/tasks-api';

export class PrismaTaskRepository implements TaskRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<Task | null> {
    const task = await this.prisma.task.findUnique({
      where: { id },
    });

    return task ? this.mapToTask(task) : null;
  }

  async findByIdWithRelations(id: string): Promise<TaskWithRelations | null> {
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: {
        assignee: {
          select: { id: true, name: true, avatarUrl: true },
        },
        createdBy: {
          select: { id: true, name: true },
        },
      },
    });

    return task ? this.mapToTaskWithRelations(task) : null;
  }

  async findAll(filters: TaskFilters): Promise<PaginatedResponse<Task>> {
    const { page = 1, pageSize = 20, ...restFilters } = filters;
    const where = this.buildWhereClause(restFilters);
    const orderBy = this.buildOrderByClause(filters);

    const [tasks, total] = await Promise.all([
      this.prisma.task.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.task.count({ where }),
    ]);

    return {
      data: tasks.map((t) => this.mapToTask(t)),
      pagination: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
        hasNext: page < Math.ceil(total / pageSize),
        hasPrev: page > 1,
      },
    };
  }

  async findAllWithRelations(filters: TaskFilters): Promise<PaginatedResponse<TaskWithRelations>> {
    const { page = 1, pageSize = 20, ...restFilters } = filters;
    const where = this.buildWhereClause(restFilters);
    const orderBy = this.buildOrderByClause(filters);

    const [tasks, total] = await Promise.all([
      this.prisma.task.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          assignee: {
            select: { id: true, name: true, avatarUrl: true },
          },
          createdBy: {
            select: { id: true, name: true },
          },
        },
      }),
      this.prisma.task.count({ where }),
    ]);

    return {
      data: tasks.map((t) => this.mapToTaskWithRelations(t)),
      pagination: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
        hasNext: page < Math.ceil(total / pageSize),
        hasPrev: page > 1,
      },
    };
  }

  async create(data: CreateTaskDto & { createdById: string }): Promise<Task> {
    const task = await this.prisma.task.create({
      data: {
        title: data.title,
        description: data.description ?? null,
        status: data.status ?? 'pending',
        priority: data.priority ?? 'medium',
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        assigneeId: data.assigneeId ?? null,
        createdById: data.createdById,
        tags: data.tags ?? [],
      },
    });

    return this.mapToTask(task);
  }

  async update(id: string, data: UpdateTaskDto): Promise<Task> {
    const task = await this.prisma.task.update({
      where: { id },
      data: {
        ...(data.title !== undefined && { title: data.title }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.status !== undefined && { 
          status: data.status,
          // Si se completa, registrar fecha
          ...(data.status === 'completed' && { completedAt: new Date() }),
          // Si se reabre, limpiar fecha de completado
          ...(data.status === 'pending' && { completedAt: null }),
        }),
        ...(data.priority !== undefined && { priority: data.priority }),
        ...(data.dueDate !== undefined && { 
          dueDate: data.dueDate ? new Date(data.dueDate) : null 
        }),
        ...(data.assigneeId !== undefined && { assigneeId: data.assigneeId }),
        ...(data.tags !== undefined && { tags: data.tags }),
      },
    });

    return this.mapToTask(task);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.task.delete({
      where: { id },
    });
  }

  async count(filters: Omit<TaskFilters, 'page' | 'pageSize'>): Promise<number> {
    const where = this.buildWhereClause(filters);
    return this.prisma.task.count({ where });
  }

  async exists(id: string): Promise<boolean> {
    const count = await this.prisma.task.count({
      where: { id },
    });
    return count > 0;
  }

  // === Private Helpers ===

  private buildWhereClause(filters: Omit<TaskFilters, 'page' | 'pageSize' | 'sortBy' | 'sortOrder'>): Prisma.TaskWhereInput {
    const where: Prisma.TaskWhereInput = {};

    if (filters.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    if (filters.status) {
      where.status = Array.isArray(filters.status)
        ? { in: filters.status }
        : filters.status;
    }

    if (filters.priority) {
      where.priority = Array.isArray(filters.priority)
        ? { in: filters.priority }
        : filters.priority;
    }

    if (filters.assigneeId !== undefined) {
      where.assigneeId = filters.assigneeId;
    }

    if (filters.createdById) {
      where.createdById = filters.createdById;
    }

    if (filters.dueBefore) {
      where.dueDate = {
        ...((where.dueDate as Prisma.DateTimeNullableFilter) ?? {}),
        lte: new Date(filters.dueBefore),
      };
    }

    if (filters.dueAfter) {
      where.dueDate = {
        ...((where.dueDate as Prisma.DateTimeNullableFilter) ?? {}),
        gte: new Date(filters.dueAfter),
      };
    }

    if (filters.isOverdue) {
      where.AND = [
        { dueDate: { lt: new Date() } },
        { status: { notIn: ['completed', 'cancelled'] } },
      ];
    }

    if (filters.tags && filters.tags.length > 0) {
      where.tags = { hasSome: filters.tags };
    }

    return where;
  }

  private buildOrderByClause(
    filters: Pick<TaskFilters, 'sortBy' | 'sortOrder'>
  ): Prisma.TaskOrderByWithRelationInput {
    const { sortBy = 'createdAt', sortOrder = 'desc' } = filters;

    const orderByMap: Record<string, Prisma.TaskOrderByWithRelationInput> = {
      title: { title: sortOrder },
      status: { status: sortOrder },
      priority: { priority: sortOrder },
      dueDate: { dueDate: sortOrder },
      createdAt: { createdAt: sortOrder },
      updatedAt: { updatedAt: sortOrder },
    };

    return orderByMap[sortBy] ?? { createdAt: 'desc' };
  }

  private mapToTask(prismaTask: Prisma.TaskGetPayload<{}>): Task {
    return {
      id: prismaTask.id,
      title: prismaTask.title,
      description: prismaTask.description,
      status: prismaTask.status,
      priority: prismaTask.priority,
      dueDate: prismaTask.dueDate?.toISOString() ?? null,
      completedAt: prismaTask.completedAt?.toISOString() ?? null,
      assigneeId: prismaTask.assigneeId,
      createdById: prismaTask.createdById,
      tags: prismaTask.tags,
      createdAt: prismaTask.createdAt.toISOString(),
      updatedAt: prismaTask.updatedAt.toISOString(),
    };
  }

  private mapToTaskWithRelations(
    prismaTask: Prisma.TaskGetPayload<{
      include: {
        assignee: { select: { id: true; name: true; avatarUrl: true } };
        createdBy: { select: { id: true; name: true } };
      };
    }>
  ): TaskWithRelations {
    return {
      ...this.mapToTask(prismaTask),
      assignee: prismaTask.assignee
        ? {
            id: prismaTask.assignee.id,
            name: prismaTask.assignee.name ?? 'Unknown',
            avatarUrl: prismaTask.assignee.avatarUrl ?? undefined,
          }
        : null,
      createdBy: {
        id: prismaTask.createdBy.id,
        name: prismaTask.createdBy.name ?? 'Unknown',
      },
    };
  }
}
```

### 6.2 Adaptador de User Directory

```typescript
// apps/cliente-x/api/src/adapters/prisma-user-directory.ts

import type { PrismaClient } from '@prisma/client';
import type { UserDirectory } from '@org/tasks-api';

export class PrismaUserDirectory implements UserDirectory {
  constructor(private readonly prisma: PrismaClient) {}

  async exists(userId: string): Promise<boolean> {
    const count = await this.prisma.user.count({
      where: { id: userId },
    });
    return count > 0;
  }

  async canBeAssigned(userId: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { isActive: true, role: true },
    });

    if (!user) return false;
    if (!user.isActive) return false;
    // Opcional: Solo ciertos roles pueden ser asignados
    // if (user.role === 'VIEWER') return false;

    return true;
  }
}
```

### 6.3 Middleware de Auth

```typescript
// apps/cliente-x/api/src/middleware/auth.middleware.ts

import type { Request, Response, NextFunction } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import { UnauthorizedError, ForbiddenError } from '@org/api-utils';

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

export function createAuthMiddleware(supabase: SupabaseClient) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const authHeader = req.headers.authorization;

      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw new UnauthorizedError('Missing or invalid authorization header');
      }

      const token = authHeader.substring(7);

      const { data, error } = await supabase.auth.getUser(token);

      if (error || !data.user) {
        throw new UnauthorizedError('Invalid or expired token');
      }

      req.user = {
        id: data.user.id,
        email: data.user.email!,
        roles: data.user.app_metadata?.roles ?? [],
      };

      next();
    } catch (err) {
      next(err);
    }
  };
}

/**
 * Middleware para requerir roles específicos.
 */
export function requireRoles(...allowedRoles: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError());
      return;
    }

    const userRoles = req.user.roles ?? [];
    const hasRole = allowedRoles.some((role) => userRoles.includes(role));

    if (!hasRole) {
      next(new ForbiddenError(`Required roles: ${allowedRoles.join(', ')}`));
      return;
    }

    next();
  };
}
```

---

## 7. Integrar Módulos

### 7.1 Setup de Rutas (API)

```typescript
// apps/cliente-x/api/src/routes/index.ts

import type { Express } from 'express';
import { createTasksRouter } from '@org/tasks-api';

import { prisma } from '../config/database';
import { supabase } from '../config/supabase';
import { createAuthMiddleware } from '../middleware/auth.middleware';
import { PrismaTaskRepository } from '../adapters/prisma-task-repository';
import { PrismaUserDirectory } from '../adapters/prisma-user-directory';

export async function setupRoutes(app: Express): Promise<void> {
  // Middleware de auth
  const authMiddleware = createAuthMiddleware(supabase);

  // Adaptadores
  const taskRepository = new PrismaTaskRepository(prisma);
  const userDirectory = new PrismaUserDirectory(prisma);

  // === Módulo Tasks ===
  const tasksRouter = createTasksRouter({
    repository: taskRepository,
    userDirectory,
    authMiddleware: authMiddleware as any,
    config: {
      validateAssignee: true,
      allowPastDueDates: false,
    },
  });
  app.use('/api/v1/tasks', tasksRouter);

  // === Agregar más módulos aquí ===
  // const projectsRouter = createProjectsRouter({ ... });
  // app.use('/api/v1/projects', projectsRouter);

  // === Rutas custom de la app ===
  // app.use('/api/v1/custom', customRouter);
}
```

### 7.2 Setup de Providers (Frontend)

```typescript
// apps/cliente-x/web/src/providers/index.tsx

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { BrowserRouter } from 'react-router-dom';
import type { ReactNode } from 'react';

import { ThemeProvider } from '@org/ui-core';
import { TasksProvider } from '@org/tasks-client';
import { TasksI18nProvider, tasksI18nEs } from '@org/tasks-ui';

import { AuthProvider, useAuth } from './auth-provider';
import { config } from '../config';

// Query Client con configuración
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

// Theme overrides del cliente
const themeOverrides = {
  colors: {
    primary: '#2563eb',
    // Personalizar según cliente
  },
};

// Provider de módulos (necesita auth)
function ModulesProvider({ children }: { children: ReactNode }) {
  const { getAccessToken, logout } = useAuth();

  return (
    <TasksProvider
      baseUrl={config.apiUrl}
      getToken={getAccessToken}
      onUnauthorized={logout}
    >
      <TasksI18nProvider translations={tasksI18nEs}>
        {children}
      </TasksI18nProvider>
    </TasksProvider>
  );
}

// Provider principal
export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ThemeProvider overrides={themeOverrides}>
          <AuthProvider>
            <ModulesProvider>
              {children}
            </ModulesProvider>
          </AuthProvider>
        </ThemeProvider>
      </BrowserRouter>
      {config.isDev && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  );
}
```

### 7.3 Auth Provider

```typescript
// apps/cliente-x/web/src/providers/auth-provider.tsx

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import { createClient, type User, type Session } from '@supabase/supabase-js';
import { config } from '../config';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  getAccessToken: () => Promise<string>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const supabase = createClient(config.supabaseUrl, config.supabaseAnonKey);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Obtener sesión inicial
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setIsLoading(false);
    });

    // Escuchar cambios de auth
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
    });
    if (error) throw error;
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }, []);

  const getAccessToken = useCallback(async () => {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (!data.session?.access_token) {
      throw new Error('No access token available');
    }
    return data.session.access_token;
  }, []);

  const logout = useCallback(() => {
    signOut().catch(console.error);
  }, [signOut]);

  const value: AuthContextValue = {
    user,
    session,
    isLoading,
    isAuthenticated: !!session,
    signIn,
    signUp,
    signOut,
    getAccessToken,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
```

### 7.4 Configuración Frontend

```typescript
// apps/cliente-x/web/src/config/index.ts

export const config = {
  apiUrl: import.meta.env.VITE_API_URL ?? 'http://localhost:3001',
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL,
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
} as const;

// Validar en desarrollo
if (config.isDev) {
  if (!config.supabaseUrl) {
    console.warn('⚠️ VITE_SUPABASE_URL not set');
  }
  if (!config.supabaseAnonKey) {
    console.warn('⚠️ VITE_SUPABASE_ANON_KEY not set');
  }
}
```

### 7.5 App Principal

```typescript
// apps/cliente-x/web/src/App.tsx

import { Routes, Route, Navigate } from 'react-router-dom';
import { Providers } from './providers';
import { useAuth } from './providers/auth-provider';

// Pages
import { LoginPage } from './pages/auth/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { TasksPage } from './pages/tasks/TasksPage';
import { TaskDetailPage } from './pages/tasks/TaskDetailPage';

// Layout
import { MainLayout } from './components/layout/MainLayout';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Auth */}
      <Route path="/login" element={<LoginPage />} />

      {/* Protected Routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="tasks" element={<TasksPage />} />
        <Route path="tasks/:id" element={<TaskDetailPage />} />
        {/* Agregar más rutas */}
      </Route>

      {/* 404 */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <Providers>
      <AppRoutes />
    </Providers>
  );
}
```

### 7.6 Ejemplo: Página de Tasks

```typescript
// apps/cliente-x/web/src/pages/tasks/TasksPage.tsx

import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { TaskFilters, TaskStatus } from '@org/tasks-types';
import { useTasks, useCreateTask, useUpdateTask } from '@org/tasks-client';
import { TaskList, TaskFilters as TaskFiltersComponent, TaskForm } from '@org/tasks-ui';
import { Button, Modal } from '@org/ui-core';

export function TasksPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<Partial<TaskFilters>>({});
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Queries y mutations
  const { data, isLoading, error, refetch } = useTasks(filters);
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();

  // Handlers
  const handleTaskClick = useCallback(
    (task: { id: string }) => {
      navigate(`/tasks/${task.id}`);
    },
    [navigate]
  );

  const handleStatusChange = useCallback(
    (taskId: string, status: TaskStatus) => {
      updateTask.mutate({ id: taskId, data: { status } });
    },
    [updateTask]
  );

  const handleCreateSubmit = useCallback(
    async (data: any) => {
      await createTask.mutateAsync(data);
      setShowCreateModal(false);
    },
    [createTask]
  );

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-[var(--color-text)]">Tareas</h1>
        <Button onClick={() => setShowCreateModal(true)}>Nueva tarea</Button>
      </div>

      {/* Filtros */}
      <div className="mb-6">
        <TaskFiltersComponent
          filters={filters}
          onChange={setFilters}
          // assigneeOptions={users} // Si tienes lista de usuarios
        />
      </div>

      {/* Lista */}
      <TaskList
        tasks={data?.data ?? []}
        isLoading={isLoading}
        error={error ?? null}
        onTaskClick={handleTaskClick}
        onStatusChange={handleStatusChange}
        onRetry={refetch}
        emptyAction={
          <Button onClick={() => setShowCreateModal(true)}>
            Crear primera tarea
          </Button>
        }
      />

      {/* Paginación */}
      {data?.pagination && data.pagination.totalPages > 1 && (
        <div className="mt-6 flex justify-center gap-2">
          <Button
            variant="outline"
            disabled={!data.pagination.hasPrev}
            onClick={() =>
              setFilters((f) => ({ ...f, page: (f.page ?? 1) - 1 }))
            }
          >
            Anterior
          </Button>
          <span className="px-4 py-2">
            Página {data.pagination.page} de {data.pagination.totalPages}
          </span>
          <Button
            variant="outline"
            disabled={!data.pagination.hasNext}
            onClick={() =>
              setFilters((f) => ({ ...f, page: (f.page ?? 1) + 1 }))
            }
          >
            Siguiente
          </Button>
        </div>
      )}

      {/* Modal de creación */}
      <Modal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Nueva tarea"
      >
        <TaskForm
          onSubmit={handleCreateSubmit}
          onCancel={() => setShowCreateModal(false)}
          isLoading={createTask.isPending}
          mode="create"
        />
      </Modal>
    </div>
  );
}
```

---

## 8. Variables de Entorno

### 8.1 API (.env)

```bash
# apps/cliente-x/api/.env.example

# Server
NODE_ENV=development
PORT=3001

# CORS
CORS_ORIGINS=http://localhost:5173

# Database (Supabase)
DATABASE_URL=postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres

# Supabase
SUPABASE_URL=https://[PROJECT-REF].supabase.co
SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Logging
LOG_LEVEL=debug
```

### 8.2 Web (.env)

```bash
# apps/cliente-x/web/.env.example

VITE_API_URL=http://localhost:3001
VITE_SUPABASE_URL=https://[PROJECT-REF].supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

### 8.3 Crear archivos de entorno

```bash
APP_NAME="cliente-x"

# Copiar ejemplos
cp apps/${APP_NAME}/api/.env.example apps/${APP_NAME}/api/.env
cp apps/${APP_NAME}/web/.env.example apps/${APP_NAME}/web/.env

# IMPORTANTE: Editar con valores reales
# No commitear .env (ya está en .gitignore)
```

---

## 9. Scripts y Comandos

### 9.1 Scripts en package.json raíz

Añadir al `package.json` raíz:

```json
{
  "scripts": {
    "dev:cliente-x": "turbo run dev --filter=@app/cliente-x-*",
    "build:cliente-x": "turbo run build --filter=@app/cliente-x-*",
    "test:cliente-x": "turbo run test --filter=@app/cliente-x-*",
    "lint:cliente-x": "turbo run lint --filter=@app/cliente-x-*",
    "db:cliente-x": "pnpm --filter=@app/cliente-x-api db:studio"
  }
}
```

### 9.2 Comandos Frecuentes

```bash
APP_NAME="cliente-x"

# === Desarrollo ===

# Iniciar API
cd apps/${APP_NAME}/api && pnpm dev

# Iniciar Web
cd apps/${APP_NAME}/web && pnpm dev

# Iniciar ambos (desde raíz)
pnpm dev:${APP_NAME}

# === Base de Datos ===

# Generar cliente Prisma
cd apps/${APP_NAME}/api && pnpm db:generate

# Aplicar cambios de schema (desarrollo)
cd apps/${APP_NAME}/api && pnpm db:push

# Crear migración (producción)
cd apps/${APP_NAME}/api && pnpm db:migrate

# Aplicar migraciones en producción
cd apps/${APP_NAME}/api && pnpm db:migrate:deploy

# Seed de datos
cd apps/${APP_NAME}/api && pnpm db:seed

# Abrir Prisma Studio
cd apps/${APP_NAME}/api && pnpm db:studio

# === Build y Deploy ===

# Build completo
pnpm build:${APP_NAME}

# Solo API
cd apps/${APP_NAME}/api && pnpm build

# Solo Web
cd apps/${APP_NAME}/web && pnpm build

# === Testing ===

# Tests de la app
pnpm test:${APP_NAME}

# Tests con watch
cd apps/${APP_NAME}/api && pnpm test:watch
```

---

## 10. Despliegue

### 10.1 Despliegue del API (Railway / Render)

#### Railway

1. Conectar repositorio en Railway
2. Configurar variables de entorno
3. Configurar build command: `pnpm install && pnpm build --filter=@app/cliente-x-api`
4. Configurar start command: `cd apps/cliente-x/api && pnpm start`

#### Render

```yaml
# render.yaml (en raíz del repo)
services:
  - type: web
    name: cliente-x-api
    env: node
    buildCommand: pnpm install && pnpm build --filter=@app/cliente-x-api && cd apps/cliente-x/api && pnpm db:migrate:deploy
    startCommand: cd apps/cliente-x/api && pnpm start
    envVars:
      - key: NODE_ENV
        value: production
      - key: DATABASE_URL
        fromDatabase:
          name: cliente-x-db
          property: connectionString
```

### 10.2 Despliegue del Web (Vercel / Netlify)

#### Vercel

```json
// apps/cliente-x/web/vercel.json
{
  "buildCommand": "cd ../.. && pnpm build --filter=@app/cliente-x-web",
  "outputDirectory": "dist",
  "installCommand": "cd ../.. && pnpm install",
  "framework": "vite"
}
```

#### Netlify

```toml
# apps/cliente-x/web/netlify.toml
[build]
  base = "apps/cliente-x/web"
  command = "cd ../.. && pnpm build --filter=@app/cliente-x-web"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

### 10.3 CI/CD para la App

```yaml
# .github/workflows/deploy-cliente-x.yml

name: Deploy Cliente X

on:
  push:
    branches: [main]
    paths:
      - 'apps/cliente-x/**'
      - 'packages/**'

jobs:
  deploy-api:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup pnpm
        uses: pnpm/action-setup@v3
        with:
          version: 8
      
      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'
      
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
      
      - name: Build API
        run: pnpm build --filter=@app/cliente-x-api
      
      # Deploy a Railway/Render via CLI o webhook
      - name: Deploy to Railway
        run: railway up
        env:
          RAILWAY_TOKEN: ${{ secrets.RAILWAY_TOKEN_CLIENTE_X }}

  deploy-web:
    runs-on: ubuntu-latest
    needs: deploy-api
    steps:
      - uses: actions/checkout@v4
      
      # Vercel auto-deploys desde el repo, o usar CLI
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_CLIENTE_X }}
          working-directory: apps/cliente-x/web
```

---

## 11. Checklist de Lanzamiento

### 11.1 Pre-lanzamiento

```
[ ] Infraestructura
    [ ] Base de datos creada y configurada
    [ ] Supabase project creado
    [ ] Dominios configurados
    [ ] SSL habilitado

[ ] Backend
    [ ] Schema Prisma finalizado
    [ ] Migraciones aplicadas en producción
    [ ] Variables de entorno configuradas
    [ ] Health check funcionando
    [ ] Logs configurados
    [ ] CORS configurado correctamente

[ ] Frontend
    [ ] Variables de entorno configuradas
    [ ] Build de producción sin errores
    [ ] Assets optimizados
    [ ] Favicon y meta tags

[ ] Auth
    [ ] Supabase Auth configurado
    [ ] Email templates personalizados
    [ ] Redirect URLs configuradas
    [ ] Usuarios de prueba creados

[ ] Testing
    [ ] Tests pasando
    [ ] Smoke tests manuales
    [ ] Pruebas de carga básicas
```

### 11.2 Post-lanzamiento

```
[ ] Monitoreo
    [ ] Logs accesibles
    [ ] Alertas configuradas
    [ ] Uptime monitoring activo

[ ] Documentación
    [ ] README actualizado
    [ ] Runbook de operaciones
    [ ] Contactos de emergencia

[ ] Backup
    [ ] Backups de BD configurados
    [ ] Procedimiento de restauración documentado

[ ] Accesos
    [ ] Credenciales documentadas (seguramente)
    [ ] Accesos del cliente configurados
```

---

## 12. Troubleshooting

### Error: "Invalid prisma client"

**Causa:** El cliente Prisma no está generado o está desactualizado.

**Solución:**
```bash
cd apps/cliente-x/api
pnpm db:generate
```

### Error: CORS blocked

**Causa:** El origen del frontend no está en la lista de CORS.

**Solución:** Verificar `CORS_ORIGINS` en el `.env` del API.

### Error: "Cannot find module '@org/...'"

**Causa:** Dependencias del workspace no instaladas.

**Solución:**
```bash
pnpm install
pnpm build
```

### Error: Supabase auth token invalid

**Causa:** El token ha expirado o las claves son incorrectas.

**Solución:**
1. Verificar `SUPABASE_URL` y `SUPABASE_ANON_KEY`
2. Verificar que el usuario tiene sesión activa
3. Verificar que `getAccessToken` se llama correctamente

### Los cambios en módulos no se reflejan

**Causa:** El build de los módulos no está actualizado.

**Solución:**
```bash
# Rebuild de módulos
pnpm build --filter=@org/tasks-*

# O rebuild completo
pnpm build
```

---

## 13. Siguiente Paso

Con la aplicación funcionando:

1. **Iterar con el cliente** - Recoger feedback
2. **Añadir módulos** - Según roadmap
3. **Personalizar** - Según requerimientos específicos
4. **Documentar** - Guías de usuario

---

**Documento creado para KameleonLabs**
