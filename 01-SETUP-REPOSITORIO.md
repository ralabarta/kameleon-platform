# Procedimiento 1: Setup del Repositorio General

## Información del Procedimiento

| Campo | Valor |
|-------|-------|
| **Versión** | 1.0 |
| **Última actualización** | Diciembre 2024 |
| **Tiempo estimado** | 4-6 horas |
| **Responsable** | Lead Developer / DevOps |
| **Prerequisitos** | Node.js 20+, pnpm 8+, Git, cuenta GitHub |

---

## Índice

1. [Crear Repositorio](#1-crear-repositorio)
2. [Estructura Base](#2-estructura-base)
3. [Configuración de Herramientas](#3-configuración-de-herramientas)
4. [Paquetes Compartidos Nivel 0](#4-paquetes-compartidos-nivel-0)
5. [Configuración de CI/CD](#5-configuración-de-cicd)
6. [Verificación Final](#6-verificación-final)

---

## 1. Crear Repositorio

### 1.1 Crear repositorio en GitHub

```bash
# Opción A: Crear desde GitHub UI
# 1. Ir a github.com/new
# 2. Nombre: kameleon-platform
# 3. Visibilidad: Private
# 4. NO inicializar con README
# 5. Click "Create repository"

# Opción B: Crear con GitHub CLI
gh repo create kameleon-platform --private --clone
cd kameleon-platform
```

### 1.2 Inicializar repositorio local

```bash
# Si usaste Opción A:
mkdir kameleon-platform
cd kameleon-platform
git init
git remote add origin git@github.com:kameleonlabs/kameleon-platform.git

# Crear rama principal
git checkout -b main
```

### 1.3 Configurar .gitignore

```bash
cat > .gitignore << 'EOF'
# Dependencies
node_modules/
.pnpm-store/

# Build outputs
dist/
build/
.next/
.turbo/

# Environment
.env
.env.local
.env.*.local
!.env.example

# IDE
.idea/
.vscode/*
!.vscode/extensions.json
!.vscode/settings.json
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Logs
*.log
npm-debug.log*
pnpm-debug.log*

# Testing
coverage/
.nyc_output/

# Prisma
prisma/migrations/**/migration_lock.toml

# Misc
*.tsbuildinfo
.eslintcache
EOF
```

### 1.4 Crear .gitattributes

```bash
cat > .gitattributes << 'EOF'
* text=auto eol=lf
*.{cmd,[cC][mM][dD]} text eol=crlf
*.{bat,[bB][aA][tT]} text eol=crlf
EOF
```

### 1.5 Commit inicial

```bash
git add .
git commit -m "chore: initial commit"
```

**✅ Checkpoint 1:** Repositorio creado y configurado.

---

## 2. Estructura Base

### 2.1 Crear estructura de directorios

```bash
# Crear toda la estructura de una vez
mkdir -p apps/.gitkeep
mkdir -p packages/shared/{types,api-utils,api-client,testing}/src
mkdir -p packages/ui-core/src/{components,theme,utils}
mkdir -p tools
mkdir -p .github/workflows
mkdir -p docs

# Crear archivos .gitkeep para directorios vacíos
touch apps/.gitkeep
```

### 2.2 Verificar estructura

```bash
tree -L 3 -a --dirsfirst
```

Debe mostrar:
```
.
├── .github
│   └── workflows
├── apps
├── docs
├── packages
│   ├── shared
│   │   ├── api-client
│   │   │   └── src
│   │   ├── api-utils
│   │   │   └── src
│   │   ├── testing
│   │   │   └── src
│   │   └── types
│   │       └── src
│   └── ui-core
│       └── src
│           ├── components
│           ├── theme
│           └── utils
├── tools
├── .gitattributes
└── .gitignore
```

### 2.3 Crear package.json raíz

```bash
cat > package.json << 'EOF'
{
  "name": "kameleon-platform",
  "version": "0.0.0",
  "private": true,
  "description": "KameleonLabs Platform - Modular application framework",
  "repository": {
    "type": "git",
    "url": "git+https://github.com/kameleonlabs/kameleon-platform.git"
  },
  "author": "KameleonLabs",
  "license": "UNLICENSED",
  "engines": {
    "node": ">=20.0.0",
    "pnpm": ">=8.0.0"
  },
  "packageManager": "pnpm@8.15.4",
  "scripts": {
    "build": "turbo run build",
    "dev": "turbo run dev",
    "lint": "turbo run lint",
    "lint:fix": "turbo run lint:fix",
    "typecheck": "turbo run typecheck",
    "test": "turbo run test",
    "test:watch": "turbo run test:watch",
    "clean": "turbo run clean && rm -rf node_modules .turbo",
    "format": "prettier --write \"**/*.{ts,tsx,js,jsx,json,md,css}\"",
    "format:check": "prettier --check \"**/*.{ts,tsx,js,jsx,json,md,css}\"",
    "prepare": "husky install",
    "changeset": "changeset",
    "version-packages": "changeset version",
    "release": "pnpm build && changeset publish"
  },
  "devDependencies": {
    "@changesets/cli": "^2.27.1",
    "@types/node": "^20.11.0",
    "husky": "^9.0.0",
    "lint-staged": "^15.2.0",
    "prettier": "^3.2.4",
    "turbo": "^2.0.0",
    "typescript": "^5.3.3"
  },
  "lint-staged": {
    "*.{ts,tsx,js,jsx}": [
      "eslint --fix",
      "prettier --write"
    ],
    "*.{json,md,css}": [
      "prettier --write"
    ]
  }
}
EOF
```

### 2.4 Crear pnpm-workspace.yaml

```bash
cat > pnpm-workspace.yaml << 'EOF'
packages:
  - 'apps/*'
  - 'apps/*/api'
  - 'apps/*/web'
  - 'packages/*'
  - 'packages/shared/*'
  - 'packages/*/types'
  - 'packages/*/api'
  - 'packages/*/client'
  - 'packages/*/ui'
EOF
```

### 2.5 Crear turbo.json

```bash
cat > turbo.json << 'EOF'
{
  "$schema": "https://turbo.build/schema.json",
  "globalDependencies": [
    "**/.env.*local",
    "**/.env"
  ],
  "globalEnv": [
    "NODE_ENV",
    "CI"
  ],
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**", "!.next/cache/**"],
      "cache": true
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "lint": {
      "dependsOn": ["^build"],
      "cache": true
    },
    "lint:fix": {
      "cache": false
    },
    "typecheck": {
      "dependsOn": ["^build"],
      "cache": true
    },
    "test": {
      "dependsOn": ["^build"],
      "outputs": ["coverage/**"],
      "cache": true
    },
    "test:watch": {
      "cache": false,
      "persistent": true
    },
    "clean": {
      "cache": false
    }
  }
}
EOF
```

### 2.6 Crear .npmrc

```bash
cat > .npmrc << 'EOF'
# Usar pnpm para gestión de dependencias
engine-strict=true
auto-install-peers=true
strict-peer-dependencies=false

# Configuración de registro (ajustar si usas registro privado)
# @org:registry=https://npm.pkg.github.com
EOF
```

### 2.7 Crear .nvmrc

```bash
echo "20" > .nvmrc
```

### 2.8 Commit estructura base

```bash
git add .
git commit -m "chore: add base project structure"
```

**✅ Checkpoint 2:** Estructura de directorios creada.

---

## 3. Configuración de Herramientas

### 3.1 TypeScript - Configuración base

```bash
cat > tsconfig.base.json << 'EOF'
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "compilerOptions": {
    // Lenguaje
    "target": "ES2022",
    "lib": ["ES2022"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "allowJs": true,
    
    // Strictness
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "noPropertyAccessFromIndexSignature": true,
    "noEmitOnError": true,
    "forceConsistentCasingInFileNames": true,
    
    // Interop
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "isolatedModules": true,
    
    // Output
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    
    // Skip
    "skipLibCheck": true
  },
  "exclude": [
    "node_modules",
    "dist",
    "build",
    ".turbo",
    "coverage"
  ]
}
EOF
```

### 3.2 TypeScript - Configuración para bibliotecas (packages)

```bash
cat > tsconfig.lib.json << 'EOF'
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "extends": "./tsconfig.base.json",
  "compilerOptions": {
    "composite": true,
    "outDir": "./dist",
    "rootDir": "./src",
    "tsBuildInfoFile": "./dist/.tsbuildinfo"
  }
}
EOF
```

### 3.3 TypeScript - Configuración para React

```bash
cat > tsconfig.react.json << 'EOF'
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "extends": "./tsconfig.base.json",
  "compilerOptions": {
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "jsx": "react-jsx",
    "types": ["vite/client"]
  }
}
EOF
```

### 3.4 TypeScript - Configuración para Node

```bash
cat > tsconfig.node.json << 'EOF'
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "extends": "./tsconfig.base.json",
  "compilerOptions": {
    "module": "CommonJS",
    "moduleResolution": "node",
    "types": ["node"]
  }
}
EOF
```

### 3.5 ESLint - Configuración

```bash
cat > eslint.config.js << 'EOF'
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactPlugin from 'eslint-plugin-react';
import reactHooksPlugin from 'eslint-plugin-react-hooks';
import importPlugin from 'eslint-plugin-import';

export default tseslint.config(
  // Ignorar archivos
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/.next/**',
      '**/coverage/**',
      '**/.turbo/**',
    ],
  },
  
  // Configuración base JS
  js.configs.recommended,
  
  // Configuración TypeScript
  ...tseslint.configs.recommendedTypeChecked,
  
  // Configuración global
  {
    languageOptions: {
      parserOptions: {
        project: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      import: importPlugin,
    },
    rules: {
      // TypeScript
      '@typescript-eslint/no-unused-vars': ['error', { 
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
      }],
      '@typescript-eslint/consistent-type-imports': ['error', {
        prefer: 'type-imports',
      }],
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/require-await': 'off',
      '@typescript-eslint/no-floating-promises': 'error',
      
      // Import
      'import/order': ['error', {
        'groups': [
          'builtin',
          'external',
          'internal',
          'parent',
          'sibling',
          'index',
        ],
        'newlines-between': 'always',
        'alphabetize': { order: 'asc' },
      }],
      'import/no-duplicates': 'error',
      
      // General
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'prefer-const': 'error',
      'no-var': 'error',
    },
  },
  
  // Configuración React (solo para archivos .tsx)
  {
    files: ['**/*.tsx'],
    plugins: {
      react: reactPlugin,
      'react-hooks': reactHooksPlugin,
    },
    settings: {
      react: {
        version: 'detect',
      },
    },
    rules: {
      ...reactPlugin.configs.recommended.rules,
      ...reactHooksPlugin.configs.recommended.rules,
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 'off',
    },
  },
);
EOF
```

### 3.6 Prettier - Configuración

```bash
cat > .prettierrc << 'EOF'
{
  "semi": true,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "es5",
  "printWidth": 100,
  "bracketSpacing": true,
  "arrowParens": "always",
  "endOfLine": "lf"
}
EOF
```

```bash
cat > .prettierignore << 'EOF'
node_modules
dist
build
.next
coverage
.turbo
pnpm-lock.yaml
*.min.js
EOF
```

### 3.7 Instalar dependencias de desarrollo base

```bash
pnpm add -D -w \
  @eslint/js \
  eslint \
  typescript-eslint \
  eslint-plugin-react \
  eslint-plugin-react-hooks \
  eslint-plugin-import \
  @types/node
```

### 3.8 Configurar Husky

```bash
pnpm exec husky install

# Pre-commit hook
cat > .husky/pre-commit << 'EOF'
#!/usr/bin/env sh
. "$(dirname -- "$0")/_/husky.sh"

pnpm exec lint-staged
EOF
chmod +x .husky/pre-commit

# Pre-push hook
cat > .husky/pre-push << 'EOF'
#!/usr/bin/env sh
. "$(dirname -- "$0")/_/husky.sh"

pnpm typecheck
pnpm test
EOF
chmod +x .husky/pre-push
```

### 3.9 Configurar Changesets

```bash
pnpm exec changeset init

cat > .changeset/config.json << 'EOF'
{
  "$schema": "https://unpkg.com/@changesets/config@3.0.0/schema.json",
  "changelog": "@changesets/cli/changelog",
  "commit": false,
  "fixed": [],
  "linked": [],
  "access": "restricted",
  "baseBranch": "main",
  "updateInternalDependencies": "patch",
  "ignore": []
}
EOF
```

### 3.10 Crear archivo de VSCode recomendado

```bash
mkdir -p .vscode

cat > .vscode/settings.json << 'EOF'
{
  "typescript.tsdk": "node_modules/typescript/lib",
  "typescript.enablePromptUseWorkspaceTsdk": true,
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": "explicit",
    "source.organizeImports": "never"
  },
  "[typescript]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  },
  "[typescriptreact]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  },
  "files.exclude": {
    "**/node_modules": true,
    "**/dist": true,
    "**/.turbo": true
  }
}
EOF

cat > .vscode/extensions.json << 'EOF'
{
  "recommendations": [
    "esbenp.prettier-vscode",
    "dbaeumer.vscode-eslint",
    "bradlc.vscode-tailwindcss",
    "prisma.prisma",
    "mikestead.dotenv"
  ]
}
EOF
```

### 3.11 Commit configuración de herramientas

```bash
git add .
git commit -m "chore: configure development tools (ts, eslint, prettier, husky)"
```

**✅ Checkpoint 3:** Herramientas de desarrollo configuradas.

---

## 4. Paquetes Compartidos Nivel 0

Los paquetes de Nivel 0 no tienen dependencias de otros paquetes del monorepo.

### 4.1 @org/types

#### 4.1.1 package.json

```bash
cat > packages/shared/types/package.json << 'EOF'
{
  "name": "@org/types",
  "version": "0.0.1",
  "description": "Shared TypeScript types for KameleonLabs Platform",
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

#### 4.1.2 tsconfig.json

```bash
cat > packages/shared/types/tsconfig.json << 'EOF'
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

#### 4.1.3 Código fuente

```bash
cat > packages/shared/types/src/index.ts << 'EOF'
// ============================================
// @org/types - Tipos compartidos
// ============================================

// === Identificadores ===
export type UserId = string;
export type EntityId = string;
export type TenantId = string;

// === Usuario ===
export interface UserSummary {
  id: UserId;
  email: string;
  name?: string;
  avatarUrl?: string;
}

export interface AuthClaims {
  sub: UserId;
  email: string;
  roles: string[];
  orgId?: TenantId;
  permissions?: string[];
  exp?: number;
  iat?: number;
}

// === Request Context ===
export interface RequestContext {
  requestId: string;
  userId?: UserId;
  tenantId?: TenantId;
  roles?: string[];
}

// === Error Response ===
export interface ErrorResponse {
  error: string;
  code: string;
  details?: unknown;
  requestId?: string;
  timestamp?: string;
}

export interface ValidationErrorDetail {
  path: string;
  message: string;
  code?: string;
}

export interface ValidationErrorResponse extends ErrorResponse {
  code: 'VALIDATION_ERROR';
  details: ValidationErrorDetail[];
}

// === Paginación ===
export interface PaginationParams {
  page?: number;
  pageSize?: number;
  cursor?: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
  nextCursor?: string;
  prevCursor?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}

// === Timestamps ===
export interface Timestamps {
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface SoftDelete {
  deletedAt?: Date | string | null;
}

export interface Auditable extends Timestamps {
  createdById?: UserId;
  updatedById?: UserId;
}

// === Sorting ===
export type SortOrder = 'asc' | 'desc';

export interface SortParams {
  sortBy?: string;
  sortOrder?: SortOrder;
}

// === Filtros base ===
export interface BaseFilters extends PaginationParams, SortParams {
  search?: string;
}

// === Result Pattern ===
export type Result<T, E = Error> = 
  | { success: true; data: T }
  | { success: false; error: E };

// === Utility Types ===
export type Nullable<T> = T | null;
export type Optional<T> = T | undefined;
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

// === HTTP ===
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type HttpStatusCode = 
  | 200 | 201 | 204 
  | 400 | 401 | 403 | 404 | 409 | 422 | 429
  | 500 | 502 | 503;
EOF
```

### 4.2 @org/api-utils

#### 4.2.1 package.json

```bash
cat > packages/shared/api-utils/package.json << 'EOF'
{
  "name": "@org/api-utils",
  "version": "0.0.1",
  "description": "Backend utilities for KameleonLabs Platform",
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
    "pino": "^8.17.2",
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

#### 4.2.2 tsconfig.json

```bash
cat > packages/shared/api-utils/tsconfig.json << 'EOF'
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

#### 4.2.3 Código fuente

```bash
# index.ts
cat > packages/shared/api-utils/src/index.ts << 'EOF'
export * from './domain-error';
export * from './async-handler';
export * from './error-middleware';
export * from './validate';
export * from './request-id';
export * from './logger';
EOF
```

```bash
# domain-error.ts
cat > packages/shared/api-utils/src/domain-error.ts << 'EOF'
import type { HttpStatusCode } from '@org/types';

export class DomainError extends Error {
  public readonly timestamp: string;

  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode: HttpStatusCode = 400,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = 'DomainError';
    this.timestamp = new Date().toISOString();
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON() {
    return {
      error: this.message,
      code: this.code,
      details: this.details,
      timestamp: this.timestamp,
    };
  }
}

// === Errores Predefinidos ===

export class NotFoundError extends DomainError {
  constructor(entity: string, id?: string) {
    super(
      'NOT_FOUND',
      id ? `${entity} with id '${id}' not found` : `${entity} not found`,
      404
    );
  }
}

export class UnauthorizedError extends DomainError {
  constructor(message = 'Authentication required') {
    super('UNAUTHORIZED', message, 401);
  }
}

export class ForbiddenError extends DomainError {
  constructor(message = 'Insufficient permissions') {
    super('FORBIDDEN', message, 403);
  }
}

export class ConflictError extends DomainError {
  constructor(message: string, details?: unknown) {
    super('CONFLICT', message, 409, details);
  }
}

export class ValidationError extends DomainError {
  constructor(details: Array<{ path: string; message: string }>) {
    super('VALIDATION_ERROR', 'Validation failed', 400, details);
  }
}

export class BadRequestError extends DomainError {
  constructor(message: string, details?: unknown) {
    super('BAD_REQUEST', message, 400, details);
  }
}

export class TooManyRequestsError extends DomainError {
  constructor(retryAfter?: number) {
    super('TOO_MANY_REQUESTS', 'Too many requests', 429, { retryAfter });
  }
}

export class InternalError extends DomainError {
  constructor(message = 'Internal server error') {
    super('INTERNAL_ERROR', message, 500);
  }
}
EOF
```

```bash
# async-handler.ts
cat > packages/shared/api-utils/src/async-handler.ts << 'EOF'
import type { Request, Response, NextFunction, RequestHandler } from 'express';

type AsyncRequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<void | Response>;

/**
 * Wrapper para handlers async de Express.
 * Captura errores de promesas y los pasa al middleware de errores.
 */
export function asyncHandler(fn: AsyncRequestHandler): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
EOF
```

```bash
# error-middleware.ts
cat > packages/shared/api-utils/src/error-middleware.ts << 'EOF'
import type { Request, Response, NextFunction, ErrorRequestHandler } from 'express';
import { DomainError } from './domain-error';
import { logger } from './logger';

interface ExtendedRequest extends Request {
  id?: string;
}

export const errorMiddleware: ErrorRequestHandler = (
  err: Error,
  req: ExtendedRequest,
  res: Response,
  _next: NextFunction
): void => {
  const requestId = req.id ?? 'unknown';

  if (err instanceof DomainError) {
    logger.warn({
      err: {
        code: err.code,
        message: err.message,
        statusCode: err.statusCode,
      },
      requestId,
    }, 'Domain error');

    res.status(err.statusCode).json({
      ...err.toJSON(),
      requestId,
    });
    return;
  }

  // Error no controlado
  logger.error({
    err: {
      name: err.name,
      message: err.message,
      stack: err.stack,
    },
    requestId,
  }, 'Unhandled error');

  const isProduction = process.env.NODE_ENV === 'production';
  
  res.status(500).json({
    error: isProduction ? 'Internal server error' : err.message,
    code: 'INTERNAL_ERROR',
    requestId,
    timestamp: new Date().toISOString(),
    ...(isProduction ? {} : { stack: err.stack }),
  });
};
EOF
```

```bash
# validate.ts
cat > packages/shared/api-utils/src/validate.ts << 'EOF'
import type { Request, Response, NextFunction } from 'express';
import { z, ZodSchema, ZodError } from 'zod';
import { ValidationError } from './domain-error';

interface ValidationSchemas {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}

/**
 * Middleware de validación con Zod.
 * Valida body, query y/o params según los schemas proporcionados.
 */
export function validate(schemas: ValidationSchemas) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (schemas.params) {
        req.params = await schemas.params.parseAsync(req.params);
      }
      if (schemas.query) {
        req.query = await schemas.query.parseAsync(req.query);
      }
      if (schemas.body) {
        req.body = await schemas.body.parseAsync(req.body);
      }
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const details = error.errors.map((e) => ({
          path: e.path.join('.'),
          message: e.message,
          code: e.code,
        }));
        next(new ValidationError(details));
      } else {
        next(error);
      }
    }
  };
}

// === Schemas comunes reutilizables ===

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  pageSize: z.coerce.number().int().positive().max(100).optional().default(20),
});

export const sortSchema = z.object({
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

export const idParamSchema = z.object({
  id: z.string().uuid('Invalid ID format'),
});

export const searchSchema = z.object({
  search: z.string().max(100).optional(),
});
EOF
```

```bash
# request-id.ts
cat > packages/shared/api-utils/src/request-id.ts << 'EOF'
import type { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

declare global {
  namespace Express {
    interface Request {
      id: string;
    }
  }
}

const REQUEST_ID_HEADER = 'x-request-id';

/**
 * Middleware que añade un ID único a cada request.
 * Si el cliente envía x-request-id, lo usa; si no, genera uno nuevo.
 */
export function requestIdMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const existingId = req.headers[REQUEST_ID_HEADER];
  req.id = (typeof existingId === 'string' ? existingId : null) ?? randomUUID();
  res.setHeader(REQUEST_ID_HEADER, req.id);
  next();
}
EOF
```

```bash
# logger.ts
cat > packages/shared/api-utils/src/logger.ts << 'EOF'
import pino from 'pino';

const isProduction = process.env.NODE_ENV === 'production';
const isTest = process.env.NODE_ENV === 'test';

export const logger = pino({
  level: process.env.LOG_LEVEL ?? (isTest ? 'silent' : 'info'),
  transport: isProduction
    ? undefined
    : {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'HH:MM:ss',
          ignore: 'pid,hostname',
        },
      },
  formatters: {
    level: (label) => ({ level: label }),
  },
  base: {
    service: process.env.SERVICE_NAME ?? 'api',
    env: process.env.NODE_ENV ?? 'development',
  },
});

/**
 * Crea un logger hijo con bindings adicionales.
 * Útil para añadir requestId, userId, etc.
 */
export function createChildLogger(bindings: Record<string, unknown>) {
  return logger.child(bindings);
}

export type Logger = typeof logger;
EOF
```

### 4.3 @org/api-client

#### 4.3.1 package.json

```bash
cat > packages/shared/api-client/package.json << 'EOF'
{
  "name": "@org/api-client",
  "version": "0.0.1",
  "description": "HTTP client utilities for KameleonLabs Platform",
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
    "@org/types": "workspace:*"
  },
  "devDependencies": {
    "tsup": "^8.0.1",
    "typescript": "^5.3.3",
    "vitest": "^1.2.0"
  },
  "publishConfig": {
    "access": "restricted"
  }
}
EOF
```

#### 4.3.2 tsconfig.json

```bash
cat > packages/shared/api-client/tsconfig.json << 'EOF'
{
  "extends": "../../../tsconfig.lib.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src",
    "lib": ["ES2022", "DOM"]
  },
  "include": ["src/**/*"]
}
EOF
```

#### 4.3.3 Código fuente

```bash
# index.ts
cat > packages/shared/api-client/src/index.ts << 'EOF'
export * from './api-error';
export * from './fetch-client';
export * from './retry';
EOF
```

```bash
# api-error.ts
cat > packages/shared/api-client/src/api-error.ts << 'EOF'
import type { HttpStatusCode } from '@org/types';

export class ApiError extends Error {
  public readonly timestamp: string;

  constructor(
    public readonly statusCode: HttpStatusCode | 0,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
    public readonly requestId?: string
  ) {
    super(message);
    this.name = 'ApiError';
    this.timestamp = new Date().toISOString();
  }

  // === Type Guards ===
  
  static isApiError(error: unknown): error is ApiError {
    return error instanceof ApiError;
  }

  static isNotFound(error: unknown): boolean {
    return ApiError.isApiError(error) && error.statusCode === 404;
  }

  static isUnauthorized(error: unknown): boolean {
    return ApiError.isApiError(error) && error.statusCode === 401;
  }

  static isForbidden(error: unknown): boolean {
    return ApiError.isApiError(error) && error.statusCode === 403;
  }

  static isValidationError(error: unknown): boolean {
    return ApiError.isApiError(error) && error.code === 'VALIDATION_ERROR';
  }

  static isNetworkError(error: unknown): boolean {
    return ApiError.isApiError(error) && error.statusCode === 0;
  }

  static isServerError(error: unknown): boolean {
    return ApiError.isApiError(error) && error.statusCode >= 500;
  }

  static isClientError(error: unknown): boolean {
    return ApiError.isApiError(error) && error.statusCode >= 400 && error.statusCode < 500;
  }
}
EOF
```

```bash
# retry.ts
cat > packages/shared/api-client/src/retry.ts << 'EOF'
import { ApiError } from './api-error';

export interface RetryConfig {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  retryableStatuses?: number[];
  onRetry?: (attempt: number, error: Error) => void;
}

const DEFAULT_RETRYABLE_STATUSES = [408, 429, 500, 502, 503, 504];

/**
 * Calcula el delay con exponential backoff + jitter.
 */
function calculateDelay(attempt: number, baseDelay: number, maxDelay: number): number {
  const exponentialDelay = baseDelay * Math.pow(2, attempt);
  const jitter = Math.random() * 0.1 * exponentialDelay;
  return Math.min(exponentialDelay + jitter, maxDelay);
}

/**
 * Ejecuta una función con reintentos automáticos.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  config: RetryConfig
): Promise<T> {
  const { 
    maxRetries, 
    baseDelay, 
    maxDelay, 
    retryableStatuses = DEFAULT_RETRYABLE_STATUSES,
    onRetry,
  } = config;

  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      const isLastAttempt = attempt === maxRetries;
      const shouldRetry =
        !isLastAttempt &&
        error instanceof ApiError &&
        retryableStatuses.includes(error.statusCode);

      if (!shouldRetry) {
        throw error;
      }

      const delay = calculateDelay(attempt, baseDelay, maxDelay);
      
      onRetry?.(attempt + 1, error);
      
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}
EOF
```

```bash
# fetch-client.ts
cat > packages/shared/api-client/src/fetch-client.ts << 'EOF'
import type { HttpMethod } from '@org/types';
import { ApiError } from './api-error';
import { withRetry, RetryConfig } from './retry';

export interface FetchClientConfig {
  baseUrl: string;
  getToken?: () => string | Promise<string>;
  timeout?: number;
  retry?: RetryConfig;
  onUnauthorized?: () => void;
  defaultHeaders?: Record<string, string>;
}

export interface RequestConfig extends Omit<RequestInit, 'body' | 'method'> {
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined | null>;
  timeout?: number;
}

interface ErrorResponseBody {
  error?: string;
  code?: string;
  details?: unknown;
  requestId?: string;
}

/**
 * Crea un cliente HTTP configurado para la plataforma.
 */
export function createFetchClient(config: FetchClientConfig) {
  const {
    baseUrl,
    getToken,
    timeout = 30000,
    retry,
    onUnauthorized,
    defaultHeaders = {},
  } = config;

  async function request<T>(
    method: HttpMethod,
    path: string,
    requestConfig: RequestConfig = {}
  ): Promise<T> {
    const { body, params, timeout: reqTimeout, headers: reqHeaders, ...init } = requestConfig;

    // Construir URL con query params
    let url = `${baseUrl}${path}`;
    if (params) {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value != null) {
          searchParams.append(key, String(value));
        }
      });
      const queryString = searchParams.toString();
      if (queryString) {
        url += `?${queryString}`;
      }
    }

    // Construir headers
    const headers = new Headers({
      'Content-Type': 'application/json',
      ...defaultHeaders,
      ...reqHeaders,
    });

    if (getToken) {
      try {
        const token = await getToken();
        if (token) {
          headers.set('Authorization', `Bearer ${token}`);
        }
      } catch {
        // Si falla obtener el token, continuar sin él
      }
    }

    // Configurar AbortController para timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      reqTimeout ?? timeout
    );

    const execute = async (): Promise<T> => {
      try {
        const response = await fetch(url, {
          ...init,
          method,
          headers,
          body: body != null ? JSON.stringify(body) : undefined,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        // Manejar errores HTTP
        if (!response.ok) {
          let errorBody: ErrorResponseBody = {};
          try {
            errorBody = await response.json();
          } catch {
            // Si no hay JSON, usar texto o defaults
          }

          if (response.status === 401 && onUnauthorized) {
            onUnauthorized();
          }

          throw new ApiError(
            response.status as any,
            errorBody.code ?? 'UNKNOWN_ERROR',
            errorBody.error ?? response.statusText,
            errorBody.details,
            errorBody.requestId
          );
        }

        // Manejar respuesta vacía (204 No Content)
        if (response.status === 204) {
          return undefined as T;
        }

        return (await response.json()) as T;
      } catch (error) {
        clearTimeout(timeoutId);

        if (error instanceof ApiError) {
          throw error;
        }

        if (error instanceof Error) {
          if (error.name === 'AbortError') {
            throw new ApiError(0, 'TIMEOUT', 'Request timeout');
          }
          throw new ApiError(0, 'NETWORK_ERROR', error.message);
        }

        throw new ApiError(0, 'UNKNOWN_ERROR', 'An unknown error occurred');
      }
    };

    // Ejecutar con o sin reintentos
    if (retry) {
      return withRetry(execute, retry);
    }

    return execute();
  }

  // Métodos de conveniencia
  return {
    get: <T>(path: string, config?: RequestConfig) =>
      request<T>('GET', path, config),

    post: <T>(path: string, body?: unknown, config?: RequestConfig) =>
      request<T>('POST', path, { ...config, body }),

    put: <T>(path: string, body?: unknown, config?: RequestConfig) =>
      request<T>('PUT', path, { ...config, body }),

    patch: <T>(path: string, body?: unknown, config?: RequestConfig) =>
      request<T>('PATCH', path, { ...config, body }),

    delete: <T>(path: string, config?: RequestConfig) =>
      request<T>('DELETE', path, config),

    request,
  };
}

export type FetchClient = ReturnType<typeof createFetchClient>;
EOF
```

### 4.4 Instalar dependencias de todos los paquetes

```bash
pnpm install
```

### 4.5 Verificar que compilan

```bash
pnpm build
```

### 4.6 Commit paquetes nivel 0

```bash
git add .
git commit -m "feat: add level 0 shared packages (types, api-utils, api-client)"
```

**✅ Checkpoint 4:** Paquetes compartidos nivel 0 creados y funcionando.

---

## 5. Configuración de CI/CD

### 5.1 Workflow de CI

```bash
cat > .github/workflows/ci.yml << 'EOF'
name: CI

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

env:
  TURBO_TOKEN: ${{ secrets.TURBO_TOKEN }}
  TURBO_TEAM: ${{ vars.TURBO_TEAM }}

jobs:
  # ============================================
  # Lint y Type Check
  # ============================================
  lint:
    name: Lint & Type Check
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup pnpm
        uses: pnpm/action-setup@v3
        with:
          version: 8

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Lint
        run: pnpm lint

      - name: Type check
        run: pnpm typecheck

      - name: Format check
        run: pnpm format:check

  # ============================================
  # Tests
  # ============================================
  test:
    name: Test
    runs-on: ubuntu-latest
    needs: lint
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup pnpm
        uses: pnpm/action-setup@v3
        with:
          version: 8

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Run tests
        run: pnpm test

      - name: Upload coverage
        uses: codecov/codecov-action@v4
        if: always()
        with:
          token: ${{ secrets.CODECOV_TOKEN }}
          fail_ci_if_error: false

  # ============================================
  # Build
  # ============================================
  build:
    name: Build
    runs-on: ubuntu-latest
    needs: [lint, test]
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup pnpm
        uses: pnpm/action-setup@v3
        with:
          version: 8

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Build all packages
        run: pnpm build

      - name: Check for build artifacts
        run: |
          # Verificar que los packages tienen dist/
          for pkg in packages/shared/*/; do
            if [ ! -d "${pkg}dist" ]; then
              echo "ERROR: Missing dist/ in $pkg"
              exit 1
            fi
          done
          echo "All packages built successfully"
EOF
```

### 5.2 Workflow de Release

```bash
cat > .github/workflows/release.yml << 'EOF'
name: Release

on:
  push:
    branches: [main]

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: false

jobs:
  release:
    name: Release
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - name: Setup pnpm
        uses: pnpm/action-setup@v3
        with:
          version: 8

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'
          registry-url: 'https://npm.pkg.github.com'

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Build
        run: pnpm build

      - name: Create Release Pull Request or Publish
        id: changesets
        uses: changesets/action@v1
        with:
          publish: pnpm release
          version: pnpm version-packages
          title: 'chore: release packages'
          commit: 'chore: release packages'
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          NPM_TOKEN: ${{ secrets.NPM_TOKEN }}
EOF
```

### 5.3 Dependabot

```bash
cat > .github/dependabot.yml << 'EOF'
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
      day: "monday"
    open-pull-requests-limit: 10
    groups:
      dev-dependencies:
        patterns:
          - "@types/*"
          - "eslint*"
          - "prettier"
          - "typescript"
          - "vitest"
          - "tsup"
      production-dependencies:
        patterns:
          - "*"
        exclude-patterns:
          - "@types/*"
          - "eslint*"
          - "prettier"
          - "typescript"
          - "vitest"
          - "tsup"
EOF
```

### 5.4 Commit CI/CD

```bash
git add .
git commit -m "ci: add GitHub Actions workflows"
```

**✅ Checkpoint 5:** CI/CD configurado.

---

## 6. Verificación Final

### 6.1 Lista de verificación

Ejecutar cada comando y verificar que pasa:

```bash
# ✅ Dependencias instaladas
pnpm install

# ✅ Lint pasa
pnpm lint

# ✅ Type check pasa
pnpm typecheck

# ✅ Build pasa
pnpm build

# ✅ Tests pasan (si hay)
pnpm test

# ✅ Format check pasa
pnpm format:check
```

### 6.2 Verificar estructura final

```bash
tree -L 4 -a --dirsfirst -I 'node_modules|dist|.git'
```

Debe mostrar:
```
.
├── .changeset
│   ├── README.md
│   └── config.json
├── .github
│   ├── workflows
│   │   ├── ci.yml
│   │   └── release.yml
│   └── dependabot.yml
├── .husky
│   ├── _
│   ├── pre-commit
│   └── pre-push
├── .vscode
│   ├── extensions.json
│   └── settings.json
├── apps
│   └── .gitkeep
├── docs
├── packages
│   ├── shared
│   │   ├── api-client
│   │   │   ├── src
│   │   │   ├── package.json
│   │   │   └── tsconfig.json
│   │   ├── api-utils
│   │   │   ├── src
│   │   │   ├── package.json
│   │   │   └── tsconfig.json
│   │   ├── testing
│   │   │   └── src
│   │   └── types
│   │       ├── src
│   │       ├── package.json
│   │       └── tsconfig.json
│   └── ui-core
│       └── src
├── tools
├── .gitattributes
├── .gitignore
├── .npmrc
├── .nvmrc
├── .prettierignore
├── .prettierrc
├── eslint.config.js
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.lib.json
├── tsconfig.node.json
├── tsconfig.react.json
└── turbo.json
```

### 6.3 Push inicial

```bash
git push -u origin main
```

### 6.4 Proteger rama main en GitHub

1. Ir a Settings > Branches
2. Add rule para `main`
3. Habilitar:
   - Require a pull request before merging
   - Require status checks to pass before merging
   - Require branches to be up to date before merging
   - Seleccionar checks: `lint`, `test`, `build`

---

## 7. Troubleshooting

### Error: "Cannot find module '@org/types'"

**Causa:** Las dependencias workspace no están linkeadas.

**Solución:**
```bash
pnpm install
```

### Error: "tsup: command not found"

**Causa:** tsup no está instalado en el paquete.

**Solución:**
```bash
cd packages/shared/<package>
pnpm add -D tsup
```

### Error: ESLint no encuentra el parser de TypeScript

**Causa:** Configuración incorrecta de parserOptions.

**Solución:** Verificar que `eslint.config.js` tiene:
```javascript
parserOptions: {
  project: true,
  tsconfigRootDir: import.meta.dirname,
},
```

### Error: pnpm-lock.yaml conflicts

**Causa:** Diferentes versiones de pnpm.

**Solución:**
```bash
rm pnpm-lock.yaml
pnpm install
```

---

## 8. Siguiente Paso

Una vez completado este procedimiento, continuar con:

**→ [Procedimiento 2: Crear Módulo Reutilizable](./02-CREAR-MODULO.md)**

---

**Documento creado para KameleonLabs**
