# KameleonLabs Platform - Arquitectura Definitiva

## 1. Visión General

### 1.1 Objetivo

Construir una plataforma modular que permita a KameleonLabs desarrollar aplicaciones a medida para clientes reutilizando el máximo código posible, manteniendo flexibilidad para personalización.

### 1.2 Decisión Arquitectónica Central

**Enfoque híbrido: Backend reutilizable + Client SDK + Componentes UI (sin páginas completas)**

```
┌─────────────────────────────────────────────────────────────────┐
│                        APLICACIÓN CLIENTE                        │
├─────────────────────────────────────────────────────────────────┤
│  Páginas específicas del cliente (composición de componentes)   │
├─────────────────────────────────────────────────────────────────┤
│                     CAPA DE MÓDULOS                              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐        │
│  │  Tasks   │  │  Auth    │  │  Files   │  │  Logs    │        │
│  │ (full)   │  │ (full)   │  │ (full)   │  │ (slim)   │        │
│  ├──────────┤  ├──────────┤  ├──────────┤  ├──────────┤        │
│  │ api      │  │ api      │  │ api      │  │ api      │        │
│  │ client   │  │ client   │  │ client   │  │ client   │        │
│  │ ui       │  │ ui       │  │ ui       │  └──────────┘        │
│  └──────────┘  └──────────┘  └──────────┘                       │
├─────────────────────────────────────────────────────────────────┤
│                     CAPA COMPARTIDA                              │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐                 │
│  │ ui-core    │  │ api-utils  │  │ api-client │                 │
│  │ (tokens,   │  │ (errors,   │  │ (fetch,    │                 │
│  │ components)│  │ validation)│  │ ApiError)  │                 │
│  └────────────┘  └────────────┘  └────────────┘                 │
└─────────────────────────────────────────────────────────────────┘
```

### 1.3 Principios Fundamentales

1. **Inversión de dependencias**: Los módulos definen puertos (interfaces), las apps proveen adaptadores
2. **Error handling centralizado**: Un solo formato de error, un solo punto de manejo
3. **Tipos como contrato**: Zod como fuente de verdad, genera tipos TS y OpenAPI
4. **Composición sobre herencia**: Componentes UI son bloques, las apps componen páginas
5. **Fail-fast en desarrollo, fail-safe en producción**: Validación estricta en dev, graceful degradation en prod

---

## 2. Categorías de Módulos

### 2.1 Módulos de Dominio (Full)

Módulos con lógica de negocio significativa y UI propia.

```
packages/<module>/
├── api/                    # @org/<module>-api
│   ├── src/
│   │   ├── domain/         # Entidades y reglas de negocio
│   │   ├── ports/          # Interfaces (repository, external services)
│   │   ├── services/       # Lógica de aplicación
│   │   ├── routes/         # Endpoints Express
│   │   ├── schemas/        # Zod schemas + OpenAPI
│   │   ├── errors/         # Errores de dominio
│   │   └── index.ts        # Exports públicos
│   ├── prisma/
│   │   └── <module>.prisma # Fragmento de schema (referencia)
│   ├── migrations/         # Scripts de migración entre versiones
│   └── package.json
│
├── client/                 # @org/<module>-client
│   ├── src/
│   │   ├── api.ts          # Cliente HTTP tipado
│   │   ├── context.tsx     # React Context + Provider
│   │   ├── hooks.ts        # React Query hooks
│   │   ├── types.ts        # Re-export de tipos
│   │   └── index.ts        # Exports públicos
│   └── package.json
│
└── ui/                     # @org/<module>-ui
    ├── src/
    │   ├── components/     # Componentes React
    │   ├── skeletons/      # Loading states
    │   ├── i18n/           # Traducciones
    │   ├── context/        # I18n context
    │   └── index.ts        # Exports públicos
    └── package.json
```

**Módulos de dominio identificados:**
- `auth` - Autenticación y usuarios
- `tasks` - Gestión de tareas
- `projects` - Gestión de proyectos
- `contacts` - Contactos y empresas
- `deals` - Oportunidades/ventas
- `files` - Gestión de archivos
- `notifications` - Notificaciones multicanal

### 2.2 Módulos de Infraestructura (Slim)

Módulos técnicos sin UI propia, usan componentes de `ui-core`.

```
packages/<module>/
├── api/                    # @org/<module>-api
│   ├── src/
│   │   ├── services/
│   │   ├── routes/
│   │   ├── schemas/
│   │   └── index.ts
│   └── package.json
│
└── client/                 # @org/<module>-client
    ├── src/
    │   ├── api.ts
    │   ├── context.tsx
    │   ├── hooks.ts
    │   └── index.ts
    └── package.json
```

**Módulos de infraestructura identificados:**
- `logs` - Sistema de logging
- `audit` - Auditoría de acciones
- `config` - Configuración dinámica
- `feature-flags` - Feature toggles

---

## 3. Estructura del Monorepo

```
kameleon-platform/
├── apps/
│   ├── cliente-x/
│   │   ├── api/
│   │   │   ├── src/
│   │   │   │   ├── adapters/       # Implementaciones de puertos
│   │   │   │   ├── config/         # Configuración de la app
│   │   │   │   └── index.ts        # Entry point
│   │   │   ├── prisma/
│   │   │   │   └── schema.prisma   # Schema compuesto (generado)
│   │   │   └── package.json
│   │   └── web/
│   │       ├── src/
│   │       │   ├── pages/          # Páginas específicas del cliente
│   │       │   ├── layouts/        # Layouts de la app
│   │       │   ├── providers/      # Configuración de providers
│   │       │   ├── theme/          # Overrides de tema
│   │       │   └── main.tsx
│   │       └── package.json
│   │
│   └── cliente-y/
│       └── ...
│
├── packages/
│   │
│   ├── shared/                     # Paquetes transversales
│   │   ├── api-utils/              # @org/api-utils
│   │   ├── api-client/             # @org/api-client
│   │   ├── types/                  # @org/types (tipos comunes)
│   │   ├── feature-flags/          # @org/feature-flags
│   │   └── testing/                # @org/testing (utilities)
│   │
│   ├── ui-core/                    # @org/ui-core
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
│   ├── logs/                       # Módulo slim
│   │   ├── api/
│   │   └── client/
│   │
│   └── ...
│
├── tools/
│   ├── compose-schema.js           # Compositor de Prisma schemas
│   └── generate-client.js          # Generador de clients desde OpenAPI
│
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── release.yml
│
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
└── tsconfig.base.json
```

---

## 4. Paquetes Compartidos

### 4.1 @org/types - Tipos Comunes

```typescript
// packages/shared/types/src/index.ts

// === Identificadores ===
export type UserId = string;
export type EntityId = string;

// === Usuario y Claims ===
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
  orgId?: string;
  permissions?: string[];
}

// === Respuestas de Error ===
export interface ErrorResponse {
  error: string;
  code: string;
  details?: unknown;
  requestId?: string;
}

export interface ValidationErrorDetail {
  path: string;
  message: string;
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

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
    nextCursor?: string;
  };
}

// === Timestamps ===
export interface Timestamps {
  createdAt: Date;
  updatedAt: Date;
}

export interface SoftDelete {
  deletedAt?: Date;
}

// === Enums Comunes ===
export type SortOrder = 'asc' | 'desc';
```

### 4.2 @org/api-utils - Utilidades Backend

```typescript
// packages/shared/api-utils/src/index.ts
export * from './async-handler';
export * from './error-middleware';
export * from './validate';
export * from './domain-error';
export * from './request-id';
export * from './logger';
```

```typescript
// packages/shared/api-utils/src/domain-error.ts
export class DomainError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode: number = 400,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = 'DomainError';
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON() {
    return {
      error: this.message,
      code: this.code,
      details: this.details,
    };
  }
}

// Errores predefinidos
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
  constructor(message: string) {
    super('CONFLICT', message, 409);
  }
}

export class ValidationError extends DomainError {
  constructor(details: Array<{ path: string; message: string }>) {
    super('VALIDATION_ERROR', 'Validation failed', 400, details);
  }
}
```

```typescript
// packages/shared/api-utils/src/async-handler.ts
import type { Request, Response, NextFunction, RequestHandler } from 'express';

type AsyncRequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<void | Response>;

export function asyncHandler(fn: AsyncRequestHandler): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
```

```typescript
// packages/shared/api-utils/src/error-middleware.ts
import type { Request, Response, NextFunction, ErrorRequestHandler } from 'express';
import { DomainError } from './domain-error';
import { logger } from './logger';

export const errorMiddleware: ErrorRequestHandler = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  const requestId = req.id;

  if (err instanceof DomainError) {
    logger.warn({
      err,
      requestId,
      code: err.code,
      statusCode: err.statusCode,
    }, 'Domain error');

    return res.status(err.statusCode).json({
      ...err.toJSON(),
      requestId,
    });
  }

  // Error no controlado
  logger.error({
    err,
    requestId,
    stack: err.stack,
  }, 'Unhandled error');

  res.status(500).json({
    error: process.env.NODE_ENV === 'production' 
      ? 'Internal server error' 
      : err.message,
    code: 'INTERNAL_ERROR',
    requestId,
  });
};
```

```typescript
// packages/shared/api-utils/src/validate.ts
import { z, ZodSchema, ZodError } from 'zod';
import type { Request, Response, NextFunction } from 'express';
import { ValidationError } from './domain-error';

interface ValidationSchemas {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}

export function validate(schemas: ValidationSchemas) {
  return async (req: Request, _res: Response, next: NextFunction) => {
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
        const details = error.errors.map(e => ({
          path: e.path.join('.'),
          message: e.message,
        }));
        next(new ValidationError(details));
      } else {
        next(error);
      }
    }
  };
}
```

```typescript
// packages/shared/api-utils/src/request-id.ts
import type { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

declare global {
  namespace Express {
    interface Request {
      id: string;
    }
  }
}

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction) {
  req.id = (req.headers['x-request-id'] as string) || randomUUID();
  res.setHeader('x-request-id', req.id);
  next();
}
```

```typescript
// packages/shared/api-utils/src/logger.ts
import pino from 'pino';

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: process.env.NODE_ENV === 'development' 
    ? { target: 'pino-pretty' } 
    : undefined,
  formatters: {
    level: (label) => ({ level: label }),
  },
  base: {
    service: process.env.SERVICE_NAME || 'api',
  },
});

export function createChildLogger(bindings: Record<string, unknown>) {
  return logger.child(bindings);
}
```

### 4.3 @org/api-client - Cliente HTTP Base

```typescript
// packages/shared/api-client/src/index.ts
export * from './fetch-client';
export * from './api-error';
export * from './retry';
```

```typescript
// packages/shared/api-client/src/api-error.ts
export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
    public readonly requestId?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }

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
}
```

```typescript
// packages/shared/api-client/src/fetch-client.ts
import { ApiError } from './api-error';
import { withRetry, RetryConfig } from './retry';

export interface FetchClientConfig {
  baseUrl: string;
  getToken?: () => string | Promise<string>;
  timeout?: number;
  retry?: RetryConfig;
  onUnauthorized?: () => void;
}

export interface RequestConfig extends Omit<RequestInit, 'body'> {
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined>;
  timeout?: number;
}

export function createFetchClient(config: FetchClientConfig) {
  const { baseUrl, getToken, timeout = 30000, retry, onUnauthorized } = config;

  async function request<T>(path: string, requestConfig: RequestConfig = {}): Promise<T> {
    const { body, params, timeout: reqTimeout, ...init } = requestConfig;
    
    // Construir URL con params
    let url = `${baseUrl}${path}`;
    if (params) {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, String(value));
        }
      });
      const queryString = searchParams.toString();
      if (queryString) {
        url += `?${queryString}`;
      }
    }

    // Construir headers
    const headers = new Headers(init.headers);
    headers.set('Content-Type', 'application/json');
    
    if (getToken) {
      const token = await getToken();
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    }

    // Configurar timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      reqTimeout ?? timeout
    );

    const execute = async () => {
      try {
        const response = await fetch(url, {
          ...init,
          headers,
          body: body ? JSON.stringify(body) : undefined,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errorBody = await response.json().catch(() => ({}));
          
          if (response.status === 401 && onUnauthorized) {
            onUnauthorized();
          }

          throw new ApiError(
            response.status,
            errorBody.code ?? 'UNKNOWN_ERROR',
            errorBody.error ?? response.statusText,
            errorBody.details,
            errorBody.requestId
          );
        }

        if (response.status === 204) {
          return undefined as T;
        }

        return response.json() as Promise<T>;
      } catch (error) {
        clearTimeout(timeoutId);
        
        if (error instanceof ApiError) {
          throw error;
        }

        if (error instanceof Error) {
          if (error.name === 'AbortError') {
            throw new ApiError(408, 'TIMEOUT', 'Request timeout');
          }
          throw new ApiError(0, 'NETWORK_ERROR', error.message);
        }

        throw error;
      }
    };

    if (retry) {
      return withRetry(execute, retry);
    }

    return execute();
  }

  return {
    get: <T>(path: string, config?: RequestConfig) => 
      request<T>(path, { ...config, method: 'GET' }),
    
    post: <T>(path: string, body?: unknown, config?: RequestConfig) => 
      request<T>(path, { ...config, method: 'POST', body }),
    
    put: <T>(path: string, body?: unknown, config?: RequestConfig) => 
      request<T>(path, { ...config, method: 'PUT', body }),
    
    patch: <T>(path: string, body?: unknown, config?: RequestConfig) => 
      request<T>(path, { ...config, method: 'PATCH', body }),
    
    delete: <T>(path: string, config?: RequestConfig) => 
      request<T>(path, { ...config, method: 'DELETE' }),
  };
}

export type FetchClient = ReturnType<typeof createFetchClient>;
```

```typescript
// packages/shared/api-client/src/retry.ts
import { ApiError } from './api-error';

export interface RetryConfig {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  retryableStatuses?: number[];
}

const DEFAULT_RETRYABLE_STATUSES = [408, 429, 500, 502, 503, 504];

export async function withRetry<T>(
  fn: () => Promise<T>,
  config: RetryConfig
): Promise<T> {
  const { maxRetries, baseDelay, maxDelay, retryableStatuses = DEFAULT_RETRYABLE_STATUSES } = config;
  
  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      const shouldRetry = 
        attempt < maxRetries &&
        error instanceof ApiError &&
        retryableStatuses.includes(error.statusCode);

      if (!shouldRetry) {
        throw error;
      }

      const delay = Math.min(baseDelay * Math.pow(2, attempt), maxDelay);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}
```

### 4.4 @org/ui-core - Sistema de Diseño Base

```typescript
// packages/ui-core/src/index.ts
export * from './theme';
export * from './utils';
export * from './components';
```

```typescript
// packages/ui-core/src/theme/tokens.ts
export const tokens = {
  colors: {
    // Colores primarios
    primary: 'var(--color-primary, #2563eb)',
    primaryHover: 'var(--color-primary-hover, #1d4ed8)',
    primaryLight: 'var(--color-primary-light, #dbeafe)',
    
    // Fondos
    background: 'var(--color-background, #ffffff)',
    backgroundSecondary: 'var(--color-background-secondary, #f9fafb)',
    backgroundTertiary: 'var(--color-background-tertiary, #f3f4f6)',
    
    // Bordes
    border: 'var(--color-border, #e5e7eb)',
    borderHover: 'var(--color-border-hover, #d1d5db)',
    
    // Texto
    text: 'var(--color-text, #111827)',
    textSecondary: 'var(--color-text-secondary, #4b5563)',
    textMuted: 'var(--color-text-muted, #9ca3af)',
    textInverse: 'var(--color-text-inverse, #ffffff)',
    
    // Estados
    success: 'var(--color-success, #10b981)',
    successLight: 'var(--color-success-light, #d1fae5)',
    warning: 'var(--color-warning, #f59e0b)',
    warningLight: 'var(--color-warning-light, #fef3c7)',
    error: 'var(--color-error, #ef4444)',
    errorLight: 'var(--color-error-light, #fee2e2)',
    info: 'var(--color-info, #3b82f6)',
    infoLight: 'var(--color-info-light, #dbeafe)',
  },
  
  spacing: {
    xs: 'var(--spacing-xs, 0.25rem)',
    sm: 'var(--spacing-sm, 0.5rem)',
    md: 'var(--spacing-md, 1rem)',
    lg: 'var(--spacing-lg, 1.5rem)',
    xl: 'var(--spacing-xl, 2rem)',
    '2xl': 'var(--spacing-2xl, 3rem)',
  },
  
  radius: {
    none: '0',
    sm: 'var(--radius-sm, 0.25rem)',
    md: 'var(--radius-md, 0.375rem)',
    lg: 'var(--radius-lg, 0.5rem)',
    xl: 'var(--radius-xl, 0.75rem)',
    full: '9999px',
  },
  
  fontSize: {
    xs: 'var(--font-size-xs, 0.75rem)',
    sm: 'var(--font-size-sm, 0.875rem)',
    base: 'var(--font-size-base, 1rem)',
    lg: 'var(--font-size-lg, 1.125rem)',
    xl: 'var(--font-size-xl, 1.25rem)',
    '2xl': 'var(--font-size-2xl, 1.5rem)',
    '3xl': 'var(--font-size-3xl, 1.875rem)',
  },
  
  fontWeight: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
  
  shadow: {
    sm: 'var(--shadow-sm, 0 1px 2px 0 rgb(0 0 0 / 0.05))',
    md: 'var(--shadow-md, 0 4px 6px -1px rgb(0 0 0 / 0.1))',
    lg: 'var(--shadow-lg, 0 10px 15px -3px rgb(0 0 0 / 0.1))',
  },
  
  transition: {
    fast: 'var(--transition-fast, 150ms ease)',
    normal: 'var(--transition-normal, 200ms ease)',
    slow: 'var(--transition-slow, 300ms ease)',
  },
} as const;

export type Tokens = typeof tokens;
```

```typescript
// packages/ui-core/src/theme/ThemeProvider.tsx
import { createContext, useContext, ReactNode, useMemo } from 'react';

interface ThemeOverrides {
  colors?: Partial<Record<string, string>>;
  spacing?: Partial<Record<string, string>>;
  radius?: Partial<Record<string, string>>;
}

interface ThemeContextValue {
  overrides: ThemeOverrides;
}

const ThemeContext = createContext<ThemeContextValue>({ overrides: {} });

interface ThemeProviderProps {
  children: ReactNode;
  overrides?: ThemeOverrides;
}

export function ThemeProvider({ children, overrides = {} }: ThemeProviderProps) {
  const cssVars = useMemo(() => {
    const vars: Record<string, string> = {};
    
    if (overrides.colors) {
      Object.entries(overrides.colors).forEach(([key, value]) => {
        vars[`--color-${key}`] = value;
      });
    }
    
    if (overrides.spacing) {
      Object.entries(overrides.spacing).forEach(([key, value]) => {
        vars[`--spacing-${key}`] = value;
      });
    }
    
    if (overrides.radius) {
      Object.entries(overrides.radius).forEach(([key, value]) => {
        vars[`--radius-${key}`] = value;
      });
    }
    
    return vars;
  }, [overrides]);

  return (
    <ThemeContext.Provider value={{ overrides }}>
      <div style={cssVars}>
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
```

```typescript
// packages/ui-core/src/utils/cn.ts
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

```typescript
// packages/ui-core/src/components/Button.tsx
import { forwardRef, ButtonHTMLAttributes } from 'react';
import { cn } from '../utils/cn';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, disabled, children, ...props }, ref) => {
    const baseStyles = 'inline-flex items-center justify-center font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';
    
    const variants = {
      primary: 'bg-[var(--color-primary)] text-[var(--color-text-inverse)] hover:bg-[var(--color-primary-hover)] focus:ring-[var(--color-primary)]',
      secondary: 'bg-[var(--color-background-secondary)] text-[var(--color-text)] hover:bg-[var(--color-background-tertiary)] focus:ring-[var(--color-primary)]',
      outline: 'border border-[var(--color-border)] bg-transparent hover:bg-[var(--color-background-secondary)] focus:ring-[var(--color-primary)]',
      ghost: 'bg-transparent hover:bg-[var(--color-background-secondary)] focus:ring-[var(--color-primary)]',
      danger: 'bg-[var(--color-error)] text-[var(--color-text-inverse)] hover:bg-red-600 focus:ring-[var(--color-error)]',
    };
    
    const sizes = {
      sm: 'h-8 px-3 text-sm rounded-[var(--radius-sm)]',
      md: 'h-10 px-4 text-sm rounded-[var(--radius-md)]',
      lg: 'h-12 px-6 text-base rounded-[var(--radius-md)]',
    };

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        disabled={disabled || loading}
        {...props}
      >
        {loading ? (
          <>
            <svg className="animate-spin -ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Loading...
          </>
        ) : children}
      </button>
    );
  }
);

Button.displayName = 'Button';
```

```typescript
// packages/ui-core/src/components/Input.tsx
import { forwardRef, InputHTMLAttributes } from 'react';
import { cn } from '../utils/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  label?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, label, id, ...props }, ref) => {
    const inputId = id || props.name;
    
    return (
      <div className="w-full">
        {label && (
          <label 
            htmlFor={inputId}
            className="block text-sm font-medium text-[var(--color-text)] mb-1"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            'w-full px-3 py-2 rounded-[var(--radius-md)]',
            'border border-[var(--color-border)]',
            'bg-[var(--color-background)]',
            'text-[var(--color-text)]',
            'placeholder:text-[var(--color-text-muted)]',
            'focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent',
            'disabled:bg-[var(--color-background-secondary)] disabled:cursor-not-allowed',
            error && 'border-[var(--color-error)] focus:ring-[var(--color-error)]',
            className
          )}
          {...props}
        />
        {error && (
          <p className="mt-1 text-sm text-[var(--color-error)]">{error}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
```

```typescript
// packages/ui-core/src/components/Select.tsx
import { forwardRef, SelectHTMLAttributes } from 'react';
import { cn } from '../utils/cn';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options: SelectOption[];
  error?: string;
  label?: string;
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, options, error, label, placeholder, id, ...props }, ref) => {
    const selectId = id || props.name;
    
    return (
      <div className="w-full">
        {label && (
          <label 
            htmlFor={selectId}
            className="block text-sm font-medium text-[var(--color-text)] mb-1"
          >
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          className={cn(
            'w-full px-3 py-2 rounded-[var(--radius-md)]',
            'border border-[var(--color-border)]',
            'bg-[var(--color-background)]',
            'text-[var(--color-text)]',
            'focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent',
            'disabled:bg-[var(--color-background-secondary)] disabled:cursor-not-allowed',
            error && 'border-[var(--color-error)] focus:ring-[var(--color-error)]',
            className
          )}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map(option => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
        {error && (
          <p className="mt-1 text-sm text-[var(--color-error)]">{error}</p>
        )}
      </div>
    );
  }
);

Select.displayName = 'Select';
```

```typescript
// packages/ui-core/src/components/Modal.tsx
import { ReactNode, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../utils/cn';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  closeOnOverlayClick?: boolean;
  closeOnEscape?: boolean;
}

export function Modal({
  open,
  onClose,
  children,
  title,
  size = 'md',
  closeOnOverlayClick = true,
  closeOnEscape = true,
}: ModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!closeOnEscape) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [open, onClose, closeOnEscape]);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  if (!open) return null;

  const sizes = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (closeOnOverlayClick && e.target === overlayRef.current) {
      onClose();
    }
  };

  return createPortal(
    <div
      ref={overlayRef}
      onClick={handleOverlayClick}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'modal-title' : undefined}
    >
      <div
        className={cn(
          'w-full mx-4 bg-[var(--color-background)] rounded-[var(--radius-lg)] shadow-lg',
          sizes[size]
        )}
      >
        {title && (
          <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-border)]">
            <h2 id="modal-title" className="text-lg font-semibold text-[var(--color-text)]">
              {title}
            </h2>
            <button
              onClick={onClose}
              className="text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
              aria-label="Close modal"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}
        <div className="p-6">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
```

```typescript
// packages/ui-core/src/components/Skeleton.tsx
import { cn } from '../utils/cn';

export interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'rectangular' | 'circular';
  width?: string | number;
  height?: string | number;
  lines?: number;
}

export function Skeleton({ 
  className, 
  variant = 'rectangular', 
  width, 
  height,
  lines = 1,
}: SkeletonProps) {
  const baseClasses = 'animate-pulse bg-[var(--color-background-tertiary)]';
  
  const variantClasses = {
    text: 'h-4 rounded',
    rectangular: 'rounded-[var(--radius-md)]',
    circular: 'rounded-full',
  };

  if (variant === 'text' && lines > 1) {
    return (
      <div className={cn('space-y-2', className)}>
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className={cn(baseClasses, variantClasses.text)}
            style={{ 
              width: i === lines - 1 ? '70%' : width,
              height,
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className={cn(baseClasses, variantClasses[variant], className)}
      style={{ width, height }}
    />
  );
}
```

```typescript
// packages/ui-core/src/components/Badge.tsx
import { ReactNode } from 'react';
import { cn } from '../utils/cn';

export interface BadgeProps {
  children: ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info';
  size?: 'sm' | 'md';
  className?: string;
}

export function Badge({ children, variant = 'default', size = 'md', className }: BadgeProps) {
  const variants = {
    default: 'bg-[var(--color-background-tertiary)] text-[var(--color-text-secondary)]',
    success: 'bg-[var(--color-success-light)] text-green-700',
    warning: 'bg-[var(--color-warning-light)] text-amber-700',
    error: 'bg-[var(--color-error-light)] text-red-700',
    info: 'bg-[var(--color-info-light)] text-blue-700',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-sm',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center font-medium rounded-full',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {children}
    </span>
  );
}
```

```typescript
// packages/ui-core/src/components/Card.tsx
import { ReactNode } from 'react';
import { cn } from '../utils/cn';

export interface CardProps {
  children: ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hover?: boolean;
  onClick?: () => void;
}

export function Card({ children, className, padding = 'md', hover, onClick }: CardProps) {
  const paddings = {
    none: '',
    sm: 'p-3',
    md: 'p-4',
    lg: 'p-6',
  };

  return (
    <div
      className={cn(
        'bg-[var(--color-background)] border border-[var(--color-border)] rounded-[var(--radius-lg)]',
        paddings[padding],
        hover && 'hover:shadow-[var(--shadow-md)] transition-shadow cursor-pointer',
        className
      )}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      {children}
    </div>
  );
}
```

```typescript
// packages/ui-core/src/components/EmptyState.tsx
import { ReactNode } from 'react';
import { cn } from '../utils/cn';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center py-12 text-center', className)}>
      {icon && (
        <div className="mb-4 text-[var(--color-text-muted)]">
          {icon}
        </div>
      )}
      <h3 className="text-lg font-medium text-[var(--color-text)]">{title}</h3>
      {description && (
        <p className="mt-1 text-sm text-[var(--color-text-muted)] max-w-sm">{description}</p>
      )}
      {action && (
        <div className="mt-4">
          {action}
        </div>
      )}
    </div>
  );
}
```

```typescript
// packages/ui-core/src/components/index.ts
export * from './Button';
export * from './Input';
export * from './Select';
export * from './Modal';
export * from './Skeleton';
export * from './Badge';
export * from './Card';
export * from './EmptyState';
```

### 4.5 @org/feature-flags - Feature Toggles

```typescript
// packages/shared/feature-flags/src/index.ts
export * from './flags';
export * from './context';
export * from './hooks';
```

```typescript
// packages/shared/feature-flags/src/flags.ts
export interface FeatureFlags {
  // Auth
  'auth.mfa': boolean;
  'auth.social-login': boolean;
  
  // Tasks
  'tasks.kanban-view': boolean;
  'tasks.recurring-tasks': boolean;
  'tasks.time-tracking': boolean;
  
  // Files
  'files.preview': boolean;
  'files.versioning': boolean;
  
  // General
  'ui.dark-mode': boolean;
  'ui.compact-mode': boolean;
}

export const defaultFlags: FeatureFlags = {
  'auth.mfa': false,
  'auth.social-login': false,
  'tasks.kanban-view': false,
  'tasks.recurring-tasks': false,
  'tasks.time-tracking': false,
  'files.preview': true,
  'files.versioning': false,
  'ui.dark-mode': false,
  'ui.compact-mode': false,
};

let currentFlags: FeatureFlags = { ...defaultFlags };

export function setFeatureFlags(flags: Partial<FeatureFlags>) {
  currentFlags = { ...currentFlags, ...flags };
}

export function getFeatureFlags(): FeatureFlags {
  return { ...currentFlags };
}

export function isEnabled(flag: keyof FeatureFlags): boolean {
  return currentFlags[flag] ?? false;
}
```

```typescript
// packages/shared/feature-flags/src/context.tsx
import { createContext, useContext, ReactNode, useState, useMemo, useCallback } from 'react';
import { FeatureFlags, defaultFlags } from './flags';

interface FeatureFlagsContextValue {
  flags: FeatureFlags;
  isEnabled: (flag: keyof FeatureFlags) => boolean;
  setFlags: (flags: Partial<FeatureFlags>) => void;
}

const FeatureFlagsContext = createContext<FeatureFlagsContextValue | null>(null);

interface FeatureFlagsProviderProps {
  children: ReactNode;
  initialFlags?: Partial<FeatureFlags>;
}

export function FeatureFlagsProvider({ children, initialFlags = {} }: FeatureFlagsProviderProps) {
  const [flags, setFlagsState] = useState<FeatureFlags>({
    ...defaultFlags,
    ...initialFlags,
  });

  const isEnabled = useCallback(
    (flag: keyof FeatureFlags) => flags[flag] ?? false,
    [flags]
  );

  const setFlags = useCallback((newFlags: Partial<FeatureFlags>) => {
    setFlagsState(prev => ({ ...prev, ...newFlags }));
  }, []);

  const value = useMemo(
    () => ({ flags, isEnabled, setFlags }),
    [flags, isEnabled, setFlags]
  );

  return (
    <FeatureFlagsContext.Provider value={value}>
      {children}
    </FeatureFlagsContext.Provider>
  );
}

export function useFeatureFlagsContext() {
  const context = useContext(FeatureFlagsContext);
  if (!context) {
    throw new Error('useFeatureFlagsContext must be used within a FeatureFlagsProvider');
  }
  return context;
}
```

```typescript
// packages/shared/feature-flags/src/hooks.ts
import { useFeatureFlagsContext } from './context';
import type { FeatureFlags } from './flags';

export function useFeatureFlag(flag: keyof FeatureFlags): boolean {
  const { isEnabled } = useFeatureFlagsContext();
  return isEnabled(flag);
}

export function useFeatureFlags() {
  const { flags, setFlags } = useFeatureFlagsContext();
  return { flags, setFlags };
}
```

---

## 5. Módulo de Ejemplo: Tasks (Full)

### 5.1 API (`@org/tasks-api`)

```typescript
// packages/tasks/api/src/index.ts
export { createTasksRouter } from './routes/tasks.routes';
export { TasksService } from './services/tasks.service';
export type { TaskRepository } from './ports/task-repository';
export * from './schemas/task.schema';
export * from './errors/task-errors';
export { tasksOpenApiSpec } from './openapi';
```

```typescript
// packages/tasks/api/src/domain/task.ts
import type { Timestamps } from '@org/types';

export type TaskStatus = 'pending' | 'in_progress' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task extends Timestamps {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: Date;
  assigneeId?: string;
  createdById: string;
}

export interface CreateTaskData {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: Date;
  assigneeId?: string;
  createdById: string;
}

export interface UpdateTaskData {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: Date | null;
  assigneeId?: string | null;
}

export interface TaskFilters {
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: string;
  createdById?: string;
  search?: string;
  dueBefore?: Date;
  dueAfter?: Date;
}
```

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

```typescript
// packages/tasks/api/src/ports/user-directory.ts
export interface UserDirectory {
  exists(userId: string): Promise<boolean>;
}

// Implementación noop para cuando no se necesita validación
export const noopUserDirectory: UserDirectory = {
  exists: async () => true,
};
```

```typescript
// packages/tasks/api/src/errors/task-errors.ts
import { DomainError, NotFoundError } from '@org/api-utils';

export class TaskNotFoundError extends NotFoundError {
  constructor(id: string) {
    super('Task', id);
  }
}

export class AssigneeNotFoundError extends DomainError {
  constructor(assigneeId: string) {
    super('ASSIGNEE_NOT_FOUND', `User with id '${assigneeId}' not found`, 400);
  }
}

export class TaskAlreadyCompletedError extends DomainError {
  constructor(id: string) {
    super('TASK_ALREADY_COMPLETED', `Task '${id}' is already completed`, 409);
  }
}
```

```typescript
// packages/tasks/api/src/schemas/task.schema.ts
import { z } from 'zod';
import { extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';

extendZodWithOpenApi(z);

// === Enums ===
export const TaskStatusSchema = z.enum(['pending', 'in_progress', 'completed']).openapi({
  description: 'Task status',
  example: 'pending',
});

export const TaskPrioritySchema = z.enum(['low', 'medium', 'high']).openapi({
  description: 'Task priority',
  example: 'medium',
});

// === Entidad ===
export const TaskSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(200),
  description: z.string().max(2000).nullish(),
  status: TaskStatusSchema,
  priority: TaskPrioritySchema,
  dueDate: z.string().datetime().nullish(),
  assigneeId: z.string().uuid().nullish(),
  createdById: z.string().uuid(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
}).openapi('Task');

// === DTOs ===
export const CreateTaskDtoSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title too long'),
  description: z.string().max(2000).optional(),
  status: TaskStatusSchema.optional().default('pending'),
  priority: TaskPrioritySchema.optional().default('medium'),
  dueDate: z.string().datetime().optional(),
  assigneeId: z.string().uuid().optional(),
}).openapi('CreateTaskDto');

export const UpdateTaskDtoSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).nullish(),
  status: TaskStatusSchema.optional(),
  priority: TaskPrioritySchema.optional(),
  dueDate: z.string().datetime().nullish(),
  assigneeId: z.string().uuid().nullish(),
}).openapi('UpdateTaskDto');

export const TaskFiltersSchema = z.object({
  status: TaskStatusSchema.optional(),
  priority: TaskPrioritySchema.optional(),
  assigneeId: z.string().uuid().optional(),
  search: z.string().max(100).optional(),
  dueBefore: z.string().datetime().optional(),
  dueAfter: z.string().datetime().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  pageSize: z.coerce.number().int().positive().max(100).optional().default(20),
}).openapi('TaskFilters');

export const TaskIdParamSchema = z.object({
  id: z.string().uuid(),
});

// === Tipos inferidos ===
export type TaskDto = z.infer<typeof TaskSchema>;
export type CreateTaskDto = z.infer<typeof CreateTaskDtoSchema>;
export type UpdateTaskDto = z.infer<typeof UpdateTaskDtoSchema>;
export type TaskFiltersDto = z.infer<typeof TaskFiltersSchema>;
```

```typescript
// packages/tasks/api/src/services/tasks.service.ts
import type { TaskRepository } from '../ports/task-repository';
import type { UserDirectory } from '../ports/user-directory';
import type { Task, CreateTaskData, UpdateTaskData, TaskFilters } from '../domain/task';
import type { PaginationParams, PaginatedResponse } from '@org/types';
import { TaskNotFoundError, AssigneeNotFoundError, TaskAlreadyCompletedError } from '../errors/task-errors';
import { noopUserDirectory } from '../ports/user-directory';

export interface TasksServiceConfig {
  userDirectory?: UserDirectory;
  validateAssignee?: boolean;
}

export class TasksService {
  private userDirectory: UserDirectory;
  private validateAssignee: boolean;

  constructor(
    private repository: TaskRepository,
    config: TasksServiceConfig = {}
  ) {
    this.userDirectory = config.userDirectory ?? noopUserDirectory;
    this.validateAssignee = config.validateAssignee ?? false;
  }

  async findById(id: string): Promise<Task> {
    const task = await this.repository.findById(id);
    if (!task) {
      throw new TaskNotFoundError(id);
    }
    return task;
  }

  async findAll(filters: TaskFilters, pagination?: PaginationParams): Promise<PaginatedResponse<Task>> {
    return this.repository.findAll(filters, pagination);
  }

  async create(data: CreateTaskData): Promise<Task> {
    if (this.validateAssignee && data.assigneeId) {
      const assigneeExists = await this.userDirectory.exists(data.assigneeId);
      if (!assigneeExists) {
        throw new AssigneeNotFoundError(data.assigneeId);
      }
    }

    return this.repository.create({
      ...data,
      status: data.status ?? 'pending',
      priority: data.priority ?? 'medium',
    });
  }

  async update(id: string, data: UpdateTaskData): Promise<Task> {
    const existing = await this.findById(id);

    if (this.validateAssignee && data.assigneeId) {
      const assigneeExists = await this.userDirectory.exists(data.assigneeId);
      if (!assigneeExists) {
        throw new AssigneeNotFoundError(data.assigneeId);
      }
    }

    // Regla de negocio: no se puede modificar una tarea completada (excepto para des-completarla)
    if (existing.status === 'completed' && data.status !== 'pending' && data.status !== 'in_progress') {
      const hasOtherChanges = Object.keys(data).some(key => key !== 'status');
      if (hasOtherChanges) {
        throw new TaskAlreadyCompletedError(id);
      }
    }

    return this.repository.update(id, data);
  }

  async delete(id: string): Promise<void> {
    const exists = await this.repository.exists(id);
    if (!exists) {
      throw new TaskNotFoundError(id);
    }
    await this.repository.delete(id);
  }

  async complete(id: string): Promise<Task> {
    return this.update(id, { status: 'completed' });
  }

  async reopen(id: string): Promise<Task> {
    return this.update(id, { status: 'pending' });
  }
}
```

```typescript
// packages/tasks/api/src/routes/tasks.routes.ts
import { Router } from 'express';
import { asyncHandler, validate } from '@org/api-utils';
import type { TaskRepository } from '../ports/task-repository';
import type { UserDirectory } from '../ports/user-directory';
import { TasksService, TasksServiceConfig } from '../services/tasks.service';
import {
  CreateTaskDtoSchema,
  UpdateTaskDtoSchema,
  TaskFiltersSchema,
  TaskIdParamSchema,
} from '../schemas/task.schema';

export interface TasksRouterConfig extends TasksServiceConfig {
  repository: TaskRepository;
}

export function createTasksRouter(config: TasksRouterConfig) {
  const router = Router();
  const service = new TasksService(config.repository, config);

  // GET /tasks
  router.get(
    '/',
    validate({ query: TaskFiltersSchema }),
    asyncHandler(async (req, res) => {
      const { page, pageSize, ...filters } = req.query;
      const result = await service.findAll(filters, { page, pageSize });
      res.json(result);
    })
  );

  // GET /tasks/:id
  router.get(
    '/:id',
    validate({ params: TaskIdParamSchema }),
    asyncHandler(async (req, res) => {
      const task = await service.findById(req.params.id);
      res.json(task);
    })
  );

  // POST /tasks
  router.post(
    '/',
    validate({ body: CreateTaskDtoSchema }),
    asyncHandler(async (req, res) => {
      const task = await service.create({
        ...req.body,
        createdById: req.user!.id,
      });
      res.status(201).json(task);
    })
  );

  // PATCH /tasks/:id
  router.patch(
    '/:id',
    validate({ params: TaskIdParamSchema, body: UpdateTaskDtoSchema }),
    asyncHandler(async (req, res) => {
      const task = await service.update(req.params.id, req.body);
      res.json(task);
    })
  );

  // DELETE /tasks/:id
  router.delete(
    '/:id',
    validate({ params: TaskIdParamSchema }),
    asyncHandler(async (req, res) => {
      await service.delete(req.params.id);
      res.status(204).send();
    })
  );

  // POST /tasks/:id/complete
  router.post(
    '/:id/complete',
    validate({ params: TaskIdParamSchema }),
    asyncHandler(async (req, res) => {
      const task = await service.complete(req.params.id);
      res.json(task);
    })
  );

  // POST /tasks/:id/reopen
  router.post(
    '/:id/reopen',
    validate({ params: TaskIdParamSchema }),
    asyncHandler(async (req, res) => {
      const task = await service.reopen(req.params.id);
      res.json(task);
    })
  );

  return router;
}
```

```typescript
// packages/tasks/api/src/openapi.ts
import { OpenAPIRegistry, OpenApiGeneratorV3 } from '@asteasolutions/zod-to-openapi';
import {
  TaskSchema,
  CreateTaskDtoSchema,
  UpdateTaskDtoSchema,
  TaskFiltersSchema,
} from './schemas/task.schema';

const registry = new OpenAPIRegistry();

// Registrar schemas
registry.register('Task', TaskSchema);
registry.register('CreateTaskDto', CreateTaskDtoSchema);
registry.register('UpdateTaskDto', UpdateTaskDtoSchema);
registry.register('TaskFilters', TaskFiltersSchema);

// Registrar paths
registry.registerPath({
  method: 'get',
  path: '/api/v1/tasks',
  summary: 'List tasks',
  description: 'Retrieve a paginated list of tasks with optional filters',
  tags: ['Tasks'],
  request: {
    query: TaskFiltersSchema,
  },
  responses: {
    200: {
      description: 'Paginated list of tasks',
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              data: { type: 'array', items: TaskSchema },
              pagination: {
                type: 'object',
                properties: {
                  total: { type: 'number' },
                  page: { type: 'number' },
                  pageSize: { type: 'number' },
                  totalPages: { type: 'number' },
                  hasNext: { type: 'boolean' },
                  hasPrev: { type: 'boolean' },
                },
              },
            },
          },
        },
      },
    },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/tasks/{id}',
  summary: 'Get task by ID',
  tags: ['Tasks'],
  request: {
    params: TaskSchema.pick({ id: true }),
  },
  responses: {
    200: {
      description: 'Task details',
      content: { 'application/json': { schema: TaskSchema } },
    },
    404: {
      description: 'Task not found',
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/tasks',
  summary: 'Create task',
  tags: ['Tasks'],
  request: {
    body: {
      content: { 'application/json': { schema: CreateTaskDtoSchema } },
    },
  },
  responses: {
    201: {
      description: 'Created task',
      content: { 'application/json': { schema: TaskSchema } },
    },
    400: {
      description: 'Validation error',
    },
  },
});

registry.registerPath({
  method: 'patch',
  path: '/api/v1/tasks/{id}',
  summary: 'Update task',
  tags: ['Tasks'],
  request: {
    params: TaskSchema.pick({ id: true }),
    body: {
      content: { 'application/json': { schema: UpdateTaskDtoSchema } },
    },
  },
  responses: {
    200: {
      description: 'Updated task',
      content: { 'application/json': { schema: TaskSchema } },
    },
    404: {
      description: 'Task not found',
    },
  },
});

registry.registerPath({
  method: 'delete',
  path: '/api/v1/tasks/{id}',
  summary: 'Delete task',
  tags: ['Tasks'],
  request: {
    params: TaskSchema.pick({ id: true }),
  },
  responses: {
    204: {
      description: 'Task deleted',
    },
    404: {
      description: 'Task not found',
    },
  },
});

const generator = new OpenApiGeneratorV3(registry.definitions);

export const tasksOpenApiSpec = generator.generateDocument({
  openapi: '3.0.0',
  info: {
    title: 'Tasks API',
    version: '1.0.0',
    description: 'API for task management',
  },
  servers: [{ url: '/api/v1' }],
});
```

```prisma
// packages/tasks/api/prisma/task.prisma
// NOTA: Este archivo es solo referencia/documentación.
// El schema ejecutable se genera con compose-schema en cada app.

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

model Task {
  id          String       @id @default(uuid()) @db.Uuid
  title       String       @db.VarChar(200)
  description String?      @db.Text
  status      TaskStatus   @default(pending)
  priority    TaskPriority @default(medium)
  dueDate     DateTime?    @db.Timestamptz
  assigneeId  String?      @db.Uuid
  createdById String       @db.Uuid
  createdAt   DateTime     @default(now()) @db.Timestamptz
  updatedAt   DateTime     @updatedAt @db.Timestamptz

  @@index([status])
  @@index([priority])
  @@index([assigneeId])
  @@index([createdById])
  @@index([dueDate])
  @@map("tasks")
}
```

### 5.2 Client (`@org/tasks-client`)

```typescript
// packages/tasks/client/src/index.ts
export * from './api';
export * from './context';
export * from './hooks';
export * from './types';
```

```typescript
// packages/tasks/client/src/types.ts
// Re-exportar tipos del API para conveniencia
export type {
  TaskDto as Task,
  CreateTaskDto,
  UpdateTaskDto,
  TaskFiltersDto as TaskFilters,
} from '@org/tasks-api';

export type { TaskStatus, TaskPriority } from '@org/tasks-api';
```

```typescript
// packages/tasks/client/src/api.ts
import { createFetchClient, FetchClient } from '@org/api-client';
import type { PaginatedResponse } from '@org/types';
import type { Task, CreateTaskDto, UpdateTaskDto, TaskFilters } from './types';

export interface TasksClient {
  list(filters?: TaskFilters): Promise<PaginatedResponse<Task>>;
  getById(id: string): Promise<Task>;
  create(data: CreateTaskDto): Promise<Task>;
  update(id: string, data: UpdateTaskDto): Promise<Task>;
  delete(id: string): Promise<void>;
  complete(id: string): Promise<Task>;
  reopen(id: string): Promise<Task>;
}

export interface CreateTasksClientConfig {
  baseUrl: string;
  getToken: () => string | Promise<string>;
  onUnauthorized?: () => void;
}

export function createTasksClient(config: CreateTasksClientConfig): TasksClient {
  const client = createFetchClient({
    baseUrl: config.baseUrl,
    getToken: config.getToken,
    onUnauthorized: config.onUnauthorized,
    retry: {
      maxRetries: 2,
      baseDelay: 1000,
      maxDelay: 5000,
    },
  });

  const basePath = '/api/v1/tasks';

  return {
    list: (filters) => 
      client.get<PaginatedResponse<Task>>(basePath, { params: filters as Record<string, string> }),
    
    getById: (id) => 
      client.get<Task>(`${basePath}/${id}`),
    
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
  };
}
```

```typescript
// packages/tasks/client/src/context.tsx
import { createContext, useContext, useMemo, ReactNode } from 'react';
import { createTasksClient, TasksClient, CreateTasksClientConfig } from './api';

interface TasksContextValue {
  client: TasksClient;
}

const TasksContext = createContext<TasksContextValue | null>(null);

interface TasksProviderProps extends CreateTasksClientConfig {
  children: ReactNode;
}

export function TasksProvider({ children, ...config }: TasksProviderProps) {
  const client = useMemo(() => createTasksClient(config), [config.baseUrl]);

  return (
    <TasksContext.Provider value={{ client }}>
      {children}
    </TasksContext.Provider>
  );
}

export function useTasksClient(): TasksClient {
  const context = useContext(TasksContext);
  if (!context) {
    throw new Error('useTasksClient must be used within a TasksProvider');
  }
  return context.client;
}
```

```typescript
// packages/tasks/client/src/hooks.ts
import {
  useQuery,
  useMutation,
  useQueryClient,
  UseQueryResult,
  UseMutationResult,
} from '@tanstack/react-query';
import { ApiError } from '@org/api-client';
import type { PaginatedResponse } from '@org/types';
import type { Task, CreateTaskDto, UpdateTaskDto, TaskFilters } from './types';
import { useTasksClient } from './context';

// === Query Keys ===
export const taskKeys = {
  all: ['tasks'] as const,
  lists: () => [...taskKeys.all, 'list'] as const,
  list: (filters?: TaskFilters) => [...taskKeys.lists(), filters] as const,
  details: () => [...taskKeys.all, 'detail'] as const,
  detail: (id: string) => [...taskKeys.details(), id] as const,
};

// === Queries ===
export function useTasks(
  filters?: TaskFilters
): UseQueryResult<PaginatedResponse<Task>, ApiError> {
  const client = useTasksClient();
  
  return useQuery({
    queryKey: taskKeys.list(filters),
    queryFn: () => client.list(filters),
    staleTime: 30_000,
  });
}

export function useTask(id: string): UseQueryResult<Task, ApiError> {
  const client = useTasksClient();
  
  return useQuery({
    queryKey: taskKeys.detail(id),
    queryFn: () => client.getById(id),
    enabled: !!id,
  });
}

// === Mutations ===
export function useCreateTask(): UseMutationResult<Task, ApiError, CreateTaskDto> {
  const client = useTasksClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data) => client.create(data),
    onSuccess: (newTask) => {
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
      queryClient.setQueryData(taskKeys.detail(newTask.id), newTask);
    },
  });
}

export function useUpdateTask(): UseMutationResult<
  Task,
  ApiError,
  { id: string; data: UpdateTaskDto }
> {
  const client = useTasksClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => client.update(id, data),
    onSuccess: (updatedTask) => {
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
      queryClient.setQueryData(taskKeys.detail(updatedTask.id), updatedTask);
    },
  });
}

export function useDeleteTask(): UseMutationResult<void, ApiError, string> {
  const client = useTasksClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => client.delete(id),
    onSuccess: (_, deletedId) => {
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
      queryClient.removeQueries({ queryKey: taskKeys.detail(deletedId) });
    },
  });
}

export function useCompleteTask(): UseMutationResult<Task, ApiError, string> {
  const client = useTasksClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => client.complete(id),
    onSuccess: (updatedTask) => {
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
      queryClient.setQueryData(taskKeys.detail(updatedTask.id), updatedTask);
    },
  });
}

export function useReopenTask(): UseMutationResult<Task, ApiError, string> {
  const client = useTasksClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => client.reopen(id),
    onSuccess: (updatedTask) => {
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
      queryClient.setQueryData(taskKeys.detail(updatedTask.id), updatedTask);
    },
  });
}
```

### 5.3 UI (`@org/tasks-ui`)

```typescript
// packages/tasks/ui/src/index.ts
export * from './components';
export * from './skeletons';
export * from './i18n';
export * from './context';
```

```typescript
// packages/tasks/ui/src/i18n/types.ts
export interface TasksTranslations {
  common: {
    loading: string;
    error: string;
    retry: string;
  };
  status: {
    pending: string;
    in_progress: string;
    completed: string;
  };
  priority: {
    low: string;
    medium: string;
    high: string;
  };
  list: {
    empty: {
      title: string;
      description: string;
    };
    error: {
      title: string;
      description: string;
    };
  };
  card: {
    due: string;
    overdue: string;
    noDueDate: string;
  };
  form: {
    title: {
      label: string;
      placeholder: string;
      required: string;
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
    submit: {
      create: string;
      update: string;
      creating: string;
      updating: string;
    };
    cancel: string;
  };
  filters: {
    search: {
      placeholder: string;
    };
    status: {
      all: string;
    };
    priority: {
      all: string;
    };
    clear: string;
  };
}
```

```typescript
// packages/tasks/ui/src/i18n/es.ts
import type { TasksTranslations } from './types';

export const es: TasksTranslations = {
  common: {
    loading: 'Cargando...',
    error: 'Ha ocurrido un error',
    retry: 'Reintentar',
  },
  status: {
    pending: 'Pendiente',
    in_progress: 'En progreso',
    completed: 'Completada',
  },
  priority: {
    low: 'Baja',
    medium: 'Media',
    high: 'Alta',
  },
  list: {
    empty: {
      title: 'No hay tareas',
      description: 'Crea tu primera tarea para empezar',
    },
    error: {
      title: 'Error al cargar tareas',
      description: 'No se pudieron cargar las tareas. Por favor, inténtalo de nuevo.',
    },
  },
  card: {
    due: 'Vence',
    overdue: 'Vencida',
    noDueDate: 'Sin fecha límite',
  },
  form: {
    title: {
      label: 'Título',
      placeholder: 'Escribe el título de la tarea',
      required: 'El título es obligatorio',
    },
    description: {
      label: 'Descripción',
      placeholder: 'Añade una descripción (opcional)',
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
      label: 'Asignado a',
      placeholder: 'Selecciona un usuario',
    },
    submit: {
      create: 'Crear tarea',
      update: 'Guardar cambios',
      creating: 'Creando...',
      updating: 'Guardando...',
    },
    cancel: 'Cancelar',
  },
  filters: {
    search: {
      placeholder: 'Buscar tareas...',
    },
    status: {
      all: 'Todos los estados',
    },
    priority: {
      all: 'Todas las prioridades',
    },
    clear: 'Limpiar filtros',
  },
};
```

```typescript
// packages/tasks/ui/src/i18n/en.ts
import type { TasksTranslations } from './types';

export const en: TasksTranslations = {
  common: {
    loading: 'Loading...',
    error: 'An error occurred',
    retry: 'Retry',
  },
  status: {
    pending: 'Pending',
    in_progress: 'In Progress',
    completed: 'Completed',
  },
  priority: {
    low: 'Low',
    medium: 'Medium',
    high: 'High',
  },
  list: {
    empty: {
      title: 'No tasks',
      description: 'Create your first task to get started',
    },
    error: {
      title: 'Error loading tasks',
      description: 'Could not load tasks. Please try again.',
    },
  },
  card: {
    due: 'Due',
    overdue: 'Overdue',
    noDueDate: 'No due date',
  },
  form: {
    title: {
      label: 'Title',
      placeholder: 'Enter task title',
      required: 'Title is required',
    },
    description: {
      label: 'Description',
      placeholder: 'Add a description (optional)',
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
      label: 'Assignee',
      placeholder: 'Select a user',
    },
    submit: {
      create: 'Create task',
      update: 'Save changes',
      creating: 'Creating...',
      updating: 'Saving...',
    },
    cancel: 'Cancel',
  },
  filters: {
    search: {
      placeholder: 'Search tasks...',
    },
    status: {
      all: 'All statuses',
    },
    priority: {
      all: 'All priorities',
    },
    clear: 'Clear filters',
  },
};
```

```typescript
// packages/tasks/ui/src/i18n/index.ts
export type { TasksTranslations } from './types';
export { es } from './es';
export { en } from './en';
```

```typescript
// packages/tasks/ui/src/context/TasksI18nContext.tsx
import { createContext, useContext, ReactNode } from 'react';
import type { TasksTranslations } from '../i18n/types';
import { es } from '../i18n/es';

const TasksI18nContext = createContext<TasksTranslations>(es);

interface TasksI18nProviderProps {
  translations: TasksTranslations;
  children: ReactNode;
}

export function TasksI18nProvider({ translations, children }: TasksI18nProviderProps) {
  return (
    <TasksI18nContext.Provider value={translations}>
      {children}
    </TasksI18nContext.Provider>
  );
}

export function useTasksI18n(): TasksTranslations {
  return useContext(TasksI18nContext);
}
```

```typescript
// packages/tasks/ui/src/context/index.ts
export * from './TasksI18nContext';
```

```typescript
// packages/tasks/ui/src/skeletons/TaskCardSkeleton.tsx
import { Skeleton, Card } from '@org/ui-core';

export function TaskCardSkeleton() {
  return (
    <Card>
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <Skeleton variant="text" width="60%" />
          <Skeleton variant="text" width="80%" className="mt-2" />
        </div>
        <Skeleton variant="rectangular" width={100} height={32} />
      </div>
      <div className="flex gap-2 mt-3">
        <Skeleton variant="rectangular" width={70} height={24} className="rounded-full" />
        <Skeleton variant="rectangular" width={90} height={24} className="rounded-full" />
      </div>
    </Card>
  );
}
```

```typescript
// packages/tasks/ui/src/skeletons/TaskListSkeleton.tsx
import { TaskCardSkeleton } from './TaskCardSkeleton';

interface TaskListSkeletonProps {
  count?: number;
}

export function TaskListSkeleton({ count = 3 }: TaskListSkeletonProps) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <TaskCardSkeleton key={i} />
      ))}
    </div>
  );
}
```

```typescript
// packages/tasks/ui/src/skeletons/index.ts
export * from './TaskCardSkeleton';
export * from './TaskListSkeleton';
```

```typescript
// packages/tasks/ui/src/components/TaskStatusBadge.tsx
import { Badge } from '@org/ui-core';
import type { TaskStatus } from '@org/tasks-client';
import { useTasksI18n } from '../context';

interface TaskStatusBadgeProps {
  status: TaskStatus;
  className?: string;
}

const statusVariants: Record<TaskStatus, 'default' | 'warning' | 'success'> = {
  pending: 'default',
  in_progress: 'warning',
  completed: 'success',
};

export function TaskStatusBadge({ status, className }: TaskStatusBadgeProps) {
  const t = useTasksI18n();
  
  return (
    <Badge variant={statusVariants[status]} className={className}>
      {t.status[status]}
    </Badge>
  );
}
```

```typescript
// packages/tasks/ui/src/components/TaskPriorityBadge.tsx
import { Badge } from '@org/ui-core';
import type { TaskPriority } from '@org/tasks-client';
import { useTasksI18n } from '../context';

interface TaskPriorityBadgeProps {
  priority: TaskPriority;
  className?: string;
}

const priorityVariants: Record<TaskPriority, 'info' | 'warning' | 'error'> = {
  low: 'info',
  medium: 'warning',
  high: 'error',
};

export function TaskPriorityBadge({ priority, className }: TaskPriorityBadgeProps) {
  const t = useTasksI18n();
  
  return (
    <Badge variant={priorityVariants[priority]} size="sm" className={className}>
      {t.priority[priority]}
    </Badge>
  );
}
```

```typescript
// packages/tasks/ui/src/components/TaskDueDateBadge.tsx
import { Badge } from '@org/ui-core';
import { useTasksI18n } from '../context';

interface TaskDueDateBadgeProps {
  dueDate?: string | Date | null;
  className?: string;
}

export function TaskDueDateBadge({ dueDate, className }: TaskDueDateBadgeProps) {
  const t = useTasksI18n();

  if (!dueDate) {
    return null;
  }

  const date = typeof dueDate === 'string' ? new Date(dueDate) : dueDate;
  const now = new Date();
  const isOverdue = date < now;

  const formattedDate = date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });

  return (
    <Badge 
      variant={isOverdue ? 'error' : 'default'} 
      size="sm" 
      className={className}
    >
      {isOverdue ? t.card.overdue : t.card.due}: {formattedDate}
    </Badge>
  );
}
```

```typescript
// packages/tasks/ui/src/components/TaskCard.tsx
import { Card, cn } from '@org/ui-core';
import type { Task, TaskStatus } from '@org/tasks-client';
import { TaskStatusBadge } from './TaskStatusBadge';
import { TaskPriorityBadge } from './TaskPriorityBadge';
import { TaskDueDateBadge } from './TaskDueDateBadge';

interface TaskCardProps {
  task: Task;
  onClick?: () => void;
  onStatusChange?: (status: TaskStatus) => void;
  className?: string;
}

export function TaskCard({ task, onClick, onStatusChange, className }: TaskCardProps) {
  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    e.stopPropagation();
    onStatusChange?.(e.target.value as TaskStatus);
  };

  return (
    <Card 
      hover={!!onClick} 
      onClick={onClick}
      className={cn('group', className)}
    >
      <div className="flex justify-between items-start gap-4">
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-[var(--color-text)] truncate">
            {task.title}
          </h3>
          {task.description && (
            <p className="mt-1 text-sm text-[var(--color-text-secondary)] line-clamp-2">
              {task.description}
            </p>
          )}
        </div>
        
        {onStatusChange && (
          <select
            value={task.status}
            onChange={handleStatusChange}
            onClick={(e) => e.stopPropagation()}
            className="text-sm border border-[var(--color-border)] rounded-[var(--radius-md)] px-2 py-1 bg-[var(--color-background)]"
          >
            <option value="pending">Pendiente</option>
            <option value="in_progress">En progreso</option>
            <option value="completed">Completada</option>
          </select>
        )}
      </div>

      <div className="flex flex-wrap gap-2 mt-3">
        <TaskStatusBadge status={task.status} />
        <TaskPriorityBadge priority={task.priority} />
        <TaskDueDateBadge dueDate={task.dueDate} />
      </div>
    </Card>
  );
}
```

```typescript
// packages/tasks/ui/src/components/TaskList.tsx
import { Button, EmptyState } from '@org/ui-core';
import type { Task, TaskStatus } from '@org/tasks-client';
import { TaskCard } from './TaskCard';
import { TaskListSkeleton } from '../skeletons';
import { useTasksI18n } from '../context';

interface TaskListProps {
  tasks: Task[];
  loading?: boolean;
  error?: Error | null;
  onTaskClick?: (task: Task) => void;
  onStatusChange?: (taskId: string, status: TaskStatus) => void;
  onRetry?: () => void;
  emptyAction?: React.ReactNode;
  skeletonCount?: number;
  className?: string;
}

export function TaskList({
  tasks,
  loading,
  error,
  onTaskClick,
  onStatusChange,
  onRetry,
  emptyAction,
  skeletonCount = 3,
  className,
}: TaskListProps) {
  const t = useTasksI18n();

  if (loading) {
    return <TaskListSkeleton count={skeletonCount} />;
  }

  if (error) {
    return (
      <EmptyState
        title={t.list.error.title}
        description={t.list.error.description}
        action={
          onRetry && (
            <Button variant="outline" onClick={onRetry}>
              {t.common.retry}
            </Button>
          )
        }
        className={className}
      />
    );
  }

  if (tasks.length === 0) {
    return (
      <EmptyState
        icon={
          <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
        }
        title={t.list.empty.title}
        description={t.list.empty.description}
        action={emptyAction}
        className={className}
      />
    );
  }

  return (
    <div className={`space-y-3 ${className ?? ''}`}>
      {tasks.map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          onClick={onTaskClick ? () => onTaskClick(task) : undefined}
          onStatusChange={
            onStatusChange 
              ? (status) => onStatusChange(task.id, status) 
              : undefined
          }
        />
      ))}
    </div>
  );
}
```

```typescript
// packages/tasks/ui/src/components/TaskFilters.tsx
import { Input, Select } from '@org/ui-core';
import type { TaskFilters, TaskStatus, TaskPriority } from '@org/tasks-client';
import { useTasksI18n } from '../context';

interface TaskFiltersProps {
  filters: Partial<TaskFilters>;
  onChange: (filters: Partial<TaskFilters>) => void;
  className?: string;
}

export function TaskFilters({ filters, onChange, className }: TaskFiltersProps) {
  const t = useTasksI18n();

  const statusOptions = [
    { value: '', label: t.filters.status.all },
    { value: 'pending', label: t.status.pending },
    { value: 'in_progress', label: t.status.in_progress },
    { value: 'completed', label: t.status.completed },
  ];

  const priorityOptions = [
    { value: '', label: t.filters.priority.all },
    { value: 'low', label: t.priority.low },
    { value: 'medium', label: t.priority.medium },
    { value: 'high', label: t.priority.high },
  ];

  const handleChange = (key: keyof TaskFilters, value: string) => {
    onChange({
      ...filters,
      [key]: value || undefined,
    });
  };

  return (
    <div className={`flex flex-wrap gap-4 ${className ?? ''}`}>
      <div className="w-full sm:w-auto sm:flex-1 sm:max-w-xs">
        <Input
          placeholder={t.filters.search.placeholder}
          value={filters.search ?? ''}
          onChange={(e) => handleChange('search', e.target.value)}
        />
      </div>

      <div className="w-full sm:w-auto sm:min-w-[150px]">
        <Select
          options={statusOptions}
          value={filters.status ?? ''}
          onChange={(e) => handleChange('status', e.target.value)}
        />
      </div>

      <div className="w-full sm:w-auto sm:min-w-[150px]">
        <Select
          options={priorityOptions}
          value={filters.priority ?? ''}
          onChange={(e) => handleChange('priority', e.target.value)}
        />
      </div>
    </div>
  );
}
```

```typescript
// packages/tasks/ui/src/components/TaskForm.tsx
import { useState, useEffect } from 'react';
import { Button, Input, Select } from '@org/ui-core';
import type { Task, CreateTaskDto, TaskStatus, TaskPriority } from '@org/tasks-client';
import { useTasksI18n } from '../context';

interface TaskFormProps {
  initialData?: Partial<Task>;
  onSubmit: (data: CreateTaskDto) => void;
  onCancel?: () => void;
  loading?: boolean;
  mode?: 'create' | 'edit';
  className?: string;
}

export function TaskForm({
  initialData,
  onSubmit,
  onCancel,
  loading,
  mode = 'create',
  className,
}: TaskFormProps) {
  const t = useTasksI18n();
  
  const [formData, setFormData] = useState<CreateTaskDto>({
    title: '',
    description: '',
    status: 'pending',
    priority: 'medium',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (initialData) {
      setFormData({
        title: initialData.title ?? '',
        description: initialData.description ?? '',
        status: initialData.status ?? 'pending',
        priority: initialData.priority ?? 'medium',
        dueDate: initialData.dueDate ? new Date(initialData.dueDate).toISOString().split('T')[0] : undefined,
        assigneeId: initialData.assigneeId ?? undefined,
      });
    }
  }, [initialData]);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.title.trim()) {
      newErrors.title = t.form.title.required;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) return;

    onSubmit({
      ...formData,
      title: formData.title.trim(),
      description: formData.description?.trim() || undefined,
      dueDate: formData.dueDate ? new Date(formData.dueDate).toISOString() : undefined,
    });
  };

  const handleChange = <K extends keyof CreateTaskDto>(
    key: K,
    value: CreateTaskDto[K]
  ) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const statusOptions = [
    { value: 'pending', label: t.status.pending },
    { value: 'in_progress', label: t.status.in_progress },
    { value: 'completed', label: t.status.completed },
  ];

  const priorityOptions = [
    { value: 'low', label: t.priority.low },
    { value: 'medium', label: t.priority.medium },
    { value: 'high', label: t.priority.high },
  ];

  const submitLabel = mode === 'create'
    ? (loading ? t.form.submit.creating : t.form.submit.create)
    : (loading ? t.form.submit.updating : t.form.submit.update);

  return (
    <form onSubmit={handleSubmit} className={`space-y-4 ${className ?? ''}`}>
      <Input
        label={t.form.title.label}
        placeholder={t.form.title.placeholder}
        value={formData.title}
        onChange={(e) => handleChange('title', e.target.value)}
        error={errors.title}
        required
      />

      <div>
        <label className="block text-sm font-medium text-[var(--color-text)] mb-1">
          {t.form.description.label}
        </label>
        <textarea
          placeholder={t.form.description.placeholder}
          value={formData.description ?? ''}
          onChange={(e) => handleChange('description', e.target.value)}
          rows={3}
          className="w-full px-3 py-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Select
          label={t.form.status.label}
          options={statusOptions}
          value={formData.status}
          onChange={(e) => handleChange('status', e.target.value as TaskStatus)}
        />

        <Select
          label={t.form.priority.label}
          options={priorityOptions}
          value={formData.priority}
          onChange={(e) => handleChange('priority', e.target.value as TaskPriority)}
        />
      </div>

      <Input
        type="date"
        label={t.form.dueDate.label}
        value={formData.dueDate ?? ''}
        onChange={(e) => handleChange('dueDate', e.target.value || undefined)}
      />

      <div className="flex justify-end gap-3 pt-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            {t.form.cancel}
          </Button>
        )}
        <Button type="submit" loading={loading}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
```

```typescript
// packages/tasks/ui/src/components/index.ts
export * from './TaskCard';
export * from './TaskList';
export * from './TaskFilters';
export * from './TaskForm';
export * from './TaskStatusBadge';
export * from './TaskPriorityBadge';
export * from './TaskDueDateBadge';
```

---

## 6. Integración en una App

### 6.1 Backend - Implementación de Adaptadores

```typescript
// apps/cliente-x/api/src/adapters/prisma-task-repository.ts
import { PrismaClient, Task as PrismaTask, Prisma } from '@prisma/client';
import type { TaskRepository } from '@org/tasks-api';
import type { Task, CreateTaskData, UpdateTaskData, TaskFilters } from '@org/tasks-api';
import type { PaginationParams, PaginatedResponse } from '@org/types';

export class PrismaTaskRepository implements TaskRepository {
  constructor(private prisma: PrismaClient) {}

  private mapToTask(prismaTask: PrismaTask): Task {
    return {
      ...prismaTask,
      dueDate: prismaTask.dueDate ?? undefined,
      description: prismaTask.description ?? undefined,
      assigneeId: prismaTask.assigneeId ?? undefined,
    };
  }

  async findById(id: string): Promise<Task | null> {
    const task = await this.prisma.task.findUnique({ where: { id } });
    return task ? this.mapToTask(task) : null;
  }

  async findAll(
    filters: TaskFilters,
    pagination: PaginationParams = {}
  ): Promise<PaginatedResponse<Task>> {
    const { page = 1, pageSize = 20 } = pagination;
    const skip = (page - 1) * pageSize;

    const where = this.buildWhere(filters);

    const [tasks, total] = await Promise.all([
      this.prisma.task.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.task.count({ where }),
    ]);

    const totalPages = Math.ceil(total / pageSize);

    return {
      data: tasks.map(this.mapToTask),
      pagination: {
        total,
        page,
        pageSize,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  async create(data: CreateTaskData): Promise<Task> {
    const task = await this.prisma.task.create({
      data: {
        title: data.title,
        description: data.description,
        status: data.status ?? 'pending',
        priority: data.priority ?? 'medium',
        dueDate: data.dueDate,
        assigneeId: data.assigneeId,
        createdById: data.createdById,
      },
    });
    return this.mapToTask(task);
  }

  async update(id: string, data: UpdateTaskData): Promise<Task> {
    const task = await this.prisma.task.update({
      where: { id },
      data: {
        title: data.title,
        description: data.description,
        status: data.status,
        priority: data.priority,
        dueDate: data.dueDate,
        assigneeId: data.assigneeId,
      },
    });
    return this.mapToTask(task);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.task.delete({ where: { id } });
  }

  async exists(id: string): Promise<boolean> {
    const count = await this.prisma.task.count({ where: { id } });
    return count > 0;
  }

  private buildWhere(filters: TaskFilters): Prisma.TaskWhereInput {
    const where: Prisma.TaskWhereInput = {};

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.priority) {
      where.priority = filters.priority;
    }

    if (filters.assigneeId) {
      where.assigneeId = filters.assigneeId;
    }

    if (filters.createdById) {
      where.createdById = filters.createdById;
    }

    if (filters.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    if (filters.dueBefore) {
      where.dueDate = { ...where.dueDate as any, lte: filters.dueBefore };
    }

    if (filters.dueAfter) {
      where.dueDate = { ...where.dueDate as any, gte: filters.dueAfter };
    }

    return where;
  }
}
```

```typescript
// apps/cliente-x/api/src/adapters/supabase-user-directory.ts
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { UserDirectory } from '@org/tasks-api';

export class SupabaseUserDirectory implements UserDirectory {
  private supabase: SupabaseClient;

  constructor(supabaseUrl: string, supabaseKey: string) {
    this.supabase = createClient(supabaseUrl, supabaseKey);
  }

  async exists(userId: string): Promise<boolean> {
    try {
      const { data, error } = await this.supabase
        .from('users')
        .select('id')
        .eq('id', userId)
        .single();

      if (error) {
        // Si el error es "not found", el usuario no existe
        if (error.code === 'PGRST116') {
          return false;
        }
        // Para otros errores, fail-open (asumimos que existe)
        console.error('Error checking user existence:', error);
        return true;
      }

      return !!data;
    } catch {
      // Fail-open en caso de error de red
      return true;
    }
  }
}
```

```typescript
// apps/cliente-x/api/src/index.ts
import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import { 
  errorMiddleware, 
  requestIdMiddleware, 
  logger,
  createChildLogger,
} from '@org/api-utils';
import { createSupabaseAuthMiddleware } from '@org/auth-api';
import { createTasksRouter } from '@org/tasks-api';

import { PrismaTaskRepository } from './adapters/prisma-task-repository';
import { SupabaseUserDirectory } from './adapters/supabase-user-directory';

// === Configuración ===
const config = {
  port: parseInt(process.env.PORT || '3000'),
  supabaseUrl: process.env.SUPABASE_URL!,
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY!,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
};

// === Inicialización ===
const app = express();
const prisma = new PrismaClient();

// === Adaptadores ===
const taskRepository = new PrismaTaskRepository(prisma);
const userDirectory = new SupabaseUserDirectory(config.supabaseUrl, config.supabaseAnonKey);

// === Middleware Global ===
app.use(cors({ origin: config.corsOrigin, credentials: true }));
app.use(express.json());
app.use(requestIdMiddleware);

// Logging de requests
app.use((req, res, next) => {
  const log = createChildLogger({ requestId: req.id });
  log.info({ method: req.method, url: req.url }, 'Incoming request');
  next();
});

// === Rutas Públicas ===
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// === Auth Middleware ===
const authMiddleware = createSupabaseAuthMiddleware({
  supabaseUrl: config.supabaseUrl,
  supabaseAnonKey: config.supabaseAnonKey,
});

// === Rutas Protegidas ===
app.use('/api/v1/tasks', authMiddleware, createTasksRouter({
  repository: taskRepository,
  userDirectory,
  validateAssignee: true,
}));

// Aquí irían más módulos...
// app.use('/api/v1/projects', authMiddleware, createProjectsRouter(...));
// app.use('/api/v1/files', authMiddleware, createFilesRouter(...));

// === Error Handling ===
app.use(errorMiddleware);

// === Start Server ===
async function start() {
  try {
    await prisma.$connect();
    logger.info('Database connected');

    app.listen(config.port, () => {
      logger.info({ port: config.port }, 'Server started');
    });
  } catch (error) {
    logger.error({ error }, 'Failed to start server');
    process.exit(1);
  }
}

start();

// === Graceful Shutdown ===
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down...');
  await prisma.$disconnect();
  process.exit(0);
});
```

### 6.2 Frontend - Configuración de Providers

```typescript
// apps/cliente-x/web/src/providers/index.tsx
import { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@org/ui-core';
import { FeatureFlagsProvider } from '@org/feature-flags';
import { AuthProvider, useAuth } from '@org/auth-client';
import { TasksProvider } from '@org/tasks-client';
import { TasksI18nProvider, es as tasksEs } from '@org/tasks-ui';
import { themeOverrides } from '../theme';
import { featureFlags } from '../config/feature-flags';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

interface ProvidersProps {
  children: ReactNode;
}

function ModulesProvider({ children }: { children: ReactNode }) {
  const { getToken, logout } = useAuth();
  const apiUrl = import.meta.env.VITE_API_URL;

  return (
    <TasksProvider
      baseUrl={apiUrl}
      getToken={getToken}
      onUnauthorized={logout}
    >
      <TasksI18nProvider translations={tasksEs}>
        {children}
      </TasksI18nProvider>
    </TasksProvider>
  );
}

export function Providers({ children }: ProvidersProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider overrides={themeOverrides}>
        <FeatureFlagsProvider initialFlags={featureFlags}>
          <AuthProvider
            supabaseUrl={import.meta.env.VITE_SUPABASE_URL}
            supabaseAnonKey={import.meta.env.VITE_SUPABASE_ANON_KEY}
          >
            <ModulesProvider>
              {children}
            </ModulesProvider>
          </AuthProvider>
        </FeatureFlagsProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
```

```typescript
// apps/cliente-x/web/src/theme/index.ts
export const themeOverrides = {
  colors: {
    primary: '#0066cc',
    primaryHover: '#0052a3',
    // Personalizar más colores según el cliente...
  },
};
```

```typescript
// apps/cliente-x/web/src/config/feature-flags.ts
import type { FeatureFlags } from '@org/feature-flags';

export const featureFlags: Partial<FeatureFlags> = {
  'tasks.kanban-view': false,
  'tasks.recurring-tasks': false,
  'files.preview': true,
  'ui.dark-mode': false,
};
```

### 6.3 Frontend - Página de Tareas

```tsx
// apps/cliente-x/web/src/pages/tasks/TasksPage.tsx
import { useState } from 'react';
import { Button, Modal } from '@org/ui-core';
import { 
  useTasks, 
  useCreateTask, 
  useUpdateTask,
  useDeleteTask,
  type TaskFilters as TaskFiltersType,
  type Task,
} from '@org/tasks-client';
import { TaskList, TaskFilters, TaskForm } from '@org/tasks-ui';
import { MainLayout } from '../../layouts/MainLayout';

export function TasksPage() {
  const [filters, setFilters] = useState<Partial<TaskFiltersType>>({});
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  const { data, isLoading, error, refetch } = useTasks(filters);
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const handleCreateSubmit = async (data: Parameters<typeof createTask.mutate>[0]) => {
    await createTask.mutateAsync(data);
    setShowCreateModal(false);
  };

  const handleEditSubmit = async (data: Parameters<typeof updateTask.mutate>[0]['data']) => {
    if (!selectedTask) return;
    await updateTask.mutateAsync({ id: selectedTask.id, data });
    setShowEditModal(false);
    setSelectedTask(null);
  };

  const handleTaskClick = (task: Task) => {
    setSelectedTask(task);
    setShowEditModal(true);
  };

  const handleStatusChange = (taskId: string, status: Task['status']) => {
    updateTask.mutate({ id: taskId, data: { status } });
  };

  const handleDelete = async () => {
    if (!selectedTask) return;
    await deleteTask.mutateAsync(selectedTask.id);
    setShowEditModal(false);
    setSelectedTask(null);
  };

  return (
    <MainLayout>
      <div className="p-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <h1 className="text-2xl font-bold text-[var(--color-text)]">
            Tareas
          </h1>
          <Button onClick={() => setShowCreateModal(true)}>
            Nueva tarea
          </Button>
        </div>

        {/* Filters */}
        <div className="mb-6">
          <TaskFilters filters={filters} onChange={setFilters} />
        </div>

        {/* List */}
        <TaskList
          tasks={data?.data ?? []}
          loading={isLoading}
          error={error}
          onTaskClick={handleTaskClick}
          onStatusChange={handleStatusChange}
          onRetry={refetch}
          emptyAction={
            <Button onClick={() => setShowCreateModal(true)}>
              Crear primera tarea
            </Button>
          }
        />

        {/* Pagination info */}
        {data?.pagination && data.pagination.total > 0 && (
          <div className="mt-4 text-sm text-[var(--color-text-muted)]">
            Mostrando {data.data.length} de {data.pagination.total} tareas
          </div>
        )}
      </div>

      {/* Create Modal */}
      <Modal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Nueva tarea"
      >
        <TaskForm
          onSubmit={handleCreateSubmit}
          onCancel={() => setShowCreateModal(false)}
          loading={createTask.isPending}
          mode="create"
        />
      </Modal>

      {/* Edit Modal */}
      <Modal
        open={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedTask(null);
        }}
        title="Editar tarea"
      >
        {selectedTask && (
          <div>
            <TaskForm
              initialData={selectedTask}
              onSubmit={handleEditSubmit}
              onCancel={() => {
                setShowEditModal(false);
                setSelectedTask(null);
              }}
              loading={updateTask.isPending}
              mode="edit"
            />
            <div className="mt-4 pt-4 border-t border-[var(--color-border)]">
              <Button
                variant="danger"
                onClick={handleDelete}
                loading={deleteTask.isPending}
              >
                Eliminar tarea
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </MainLayout>
  );
}
```

---

## 7. Herramientas y CI/CD

### 7.1 Compose Schema (Prisma)

```javascript
// tools/compose-schema.js
const fs = require('fs');
const path = require('path');
const glob = require('glob');

const PACKAGES_DIR = path.join(__dirname, '../packages');

function composeSchema(outputDir) {
  if (!outputDir) {
    console.error('Usage: node compose-schema.js <output-dir>');
    process.exit(1);
  }

  // Header común
  const header = `
// ============================================
// AUTO-GENERATED - DO NOT EDIT MANUALLY
// Generated by tools/compose-schema.js
// ============================================

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
`;

  // Encontrar todos los fragmentos .prisma en packages
  const fragments = glob.sync(`${PACKAGES_DIR}/**/prisma/*.prisma`);

  let schema = header;

  for (const fragmentPath of fragments) {
    const content = fs.readFileSync(fragmentPath, 'utf-8');
    const moduleName = fragmentPath.split('/packages/')[1].split('/')[0];
    
    schema += `\n// ============================================\n`;
    schema += `// Module: ${moduleName}\n`;
    schema += `// Source: ${fragmentPath}\n`;
    schema += `// ============================================\n`;
    
    // Filtrar líneas de generator y datasource (ya están en el header)
    const filteredContent = content
      .split('\n')
      .filter(line => {
        const trimmed = line.trim();
        return !trimmed.startsWith('generator ') && 
               !trimmed.startsWith('datasource ') &&
               !trimmed.startsWith('provider =') &&
               !trimmed.startsWith('url =');
      })
      .join('\n');
    
    schema += filteredContent;
    schema += '\n';
  }

  const outputPath = path.join(outputDir, 'schema.prisma');
  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(outputPath, schema);

  console.log(`✅ Schema composed: ${outputPath}`);
  console.log(`   Included ${fragments.length} fragments`);
}

// Ejecutar
const outputDir = process.argv[2];
composeSchema(outputDir);
```

```json
// package.json (root)
{
  "name": "kameleon-platform",
  "private": true,
  "workspaces": [
    "apps/*",
    "packages/*",
    "packages/shared/*"
  ],
  "scripts": {
    "build": "turbo run build",
    "dev": "turbo run dev",
    "lint": "turbo run lint",
    "test": "turbo run test",
    "typecheck": "turbo run typecheck",
    "clean": "turbo run clean && rm -rf node_modules",
    "db:compose": "node tools/compose-schema.js",
    "db:compose:cliente-x": "node tools/compose-schema.js apps/cliente-x/api/prisma",
    "format": "prettier --write \"**/*.{ts,tsx,js,jsx,json,md}\"",
    "changeset": "changeset",
    "version-packages": "changeset version",
    "release": "turbo run build --filter=@org/* && changeset publish"
  },
  "devDependencies": {
    "@changesets/cli": "^2.27.0",
    "prettier": "^3.2.0",
    "turbo": "^2.0.0",
    "typescript": "^5.4.0"
  },
  "packageManager": "pnpm@8.15.0",
  "engines": {
    "node": ">=20.0.0"
  }
}
```

```yaml
# pnpm-workspace.yaml
packages:
  - 'apps/*'
  - 'packages/*'
  - 'packages/shared/*'
```

```json
// turbo.json
{
  "$schema": "https://turbo.build/schema.json",
  "globalDependencies": ["**/.env.*local"],
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**", "!.next/cache/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "lint": {
      "dependsOn": ["^build"]
    },
    "typecheck": {
      "dependsOn": ["^build"]
    },
    "test": {
      "dependsOn": ["^build"],
      "outputs": ["coverage/**"]
    },
    "clean": {
      "cache": false
    }
  }
}
```

### 7.2 GitHub Actions CI

```yaml
# .github/workflows/ci.yml
name: CI

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

env:
  TURBO_TOKEN: ${{ secrets.TURBO_TOKEN }}
  TURBO_TEAM: ${{ vars.TURBO_TEAM }}

jobs:
  lint-and-typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - uses: pnpm/action-setup@v3
        with:
          version: 8
          
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'
          
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
        
      - name: Lint
        run: pnpm lint
        
      - name: Typecheck
        run: pnpm typecheck

  test:
    runs-on: ubuntu-latest
    needs: lint-and-typecheck
    steps:
      - uses: actions/checkout@v4
      
      - uses: pnpm/action-setup@v3
        with:
          version: 8
          
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'
          
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
        
      - name: Run tests
        run: pnpm test
        
      - name: Upload coverage
        uses: codecov/codecov-action@v4
        with:
          token: ${{ secrets.CODECOV_TOKEN }}

  prisma-check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - uses: pnpm/action-setup@v3
        with:
          version: 8
          
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'
          
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
        
      - name: Compose schema (cliente-x)
        run: pnpm db:compose:cliente-x
        
      - name: Validate schema
        run: npx prisma validate --schema apps/cliente-x/api/prisma/schema.prisma
        
      - name: Check for uncommitted changes
        run: |
          if [[ -n $(git status --porcelain) ]]; then
            echo "::error::Schema changed after compose. Run 'pnpm db:compose:cliente-x' and commit."
            git diff
            exit 1
          fi

  build:
    runs-on: ubuntu-latest
    needs: [lint-and-typecheck, test, prisma-check]
    steps:
      - uses: actions/checkout@v4
      
      - uses: pnpm/action-setup@v3
        with:
          version: 8
          
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'
          
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
        
      - name: Build
        run: pnpm build
```

### 7.3 Release Workflow

```yaml
# .github/workflows/release.yml
name: Release

on:
  push:
    branches: [main]

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
          
      - uses: pnpm/action-setup@v3
        with:
          version: 8
          
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'
          registry-url: 'https://npm.pkg.github.com'
          
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
        
      - name: Create Release Pull Request or Publish
        id: changesets
        uses: changesets/action@v1
        with:
          publish: pnpm release
          version: pnpm version-packages
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          NPM_TOKEN: ${{ secrets.NPM_TOKEN }}
```

---

## 8. Hoja de Ruta

### Fase 0: Fundamentos (Semanas 1-2)

**Objetivo:** Establecer la infraestructura base del monorepo.

| Tarea | Entregable | Responsable |
|-------|------------|-------------|
| Setup monorepo | pnpm + turbo configurados | DevOps |
| Configuración TS | tsconfig.base.json + referencias | Lead Dev |
| ESLint + Prettier | Reglas compartidas | Lead Dev |
| @org/types | Tipos comunes definidos | Lead Dev |
| @org/api-utils | asyncHandler, errorMiddleware, validate, logger | Backend Dev |
| @org/api-client | fetchJson, ApiError, retry | Frontend Dev |
| CI básico | GitHub Actions (lint, typecheck) | DevOps |

**Criterios de aceptación:**
- [ ] `pnpm install` funciona sin errores
- [ ] `pnpm build` compila todos los packages
- [ ] `pnpm lint` y `pnpm typecheck` pasan
- [ ] CI ejecuta en cada PR

### Fase 1: UI Core (Semana 3)

**Objetivo:** Sistema de diseño base funcional.

| Tarea | Entregable |
|-------|------------|
| Tokens CSS | Variables definidas en tokens.ts |
| ThemeProvider | Context + overrides funcionando |
| Componentes base | Button, Input, Select, Modal, Skeleton, Badge, Card, EmptyState |
| Storybook | Documentación visual de componentes |

**Criterios de aceptación:**
- [ ] Todos los componentes renderizan correctamente
- [ ] Theming funciona (cambiar primary color se refleja)
- [ ] Storybook desplegado

### Fase 2: Auth (Semanas 4-5)

**Objetivo:** Autenticación completa con Supabase.

| Tarea | Package |
|-------|---------|
| Middleware auth | @org/auth-api |
| AuthProvider + hooks | @org/auth-client |
| LoginForm, RegisterForm | @org/auth-ui |
| Tests de integración | - |

**Criterios de aceptación:**
- [ ] Login/logout funciona end-to-end
- [ ] Token se refresca automáticamente
- [ ] Rutas protegidas redirigen a login
- [ ] Tests pasan con Supabase local

### Fase 3: Primer Módulo de Dominio - Tasks (Semanas 6-7)

**Objetivo:** Módulo completo de tareas como referencia.

| Tarea | Package |
|-------|---------|
| Domain + ports | @org/tasks-api |
| Schemas Zod + OpenAPI | @org/tasks-api |
| Routes + Service | @org/tasks-api |
| Client + hooks | @org/tasks-client |
| Componentes UI | @org/tasks-ui |
| i18n (es/en) | @org/tasks-ui |
| Tests unitarios | Todos |
| Documentación | README por package |

**Criterios de aceptación:**
- [ ] CRUD completo funciona
- [ ] Validación Zod en backend
- [ ] OpenAPI spec generada
- [ ] Componentes tematizables
- [ ] i18n funcionando
- [ ] Coverage > 80%

### Fase 4: Primera App Real (Semanas 8-10)

**Objetivo:** Validar arquitectura en producción.

| Tarea | Entregable |
|-------|------------|
| Crear app cliente-piloto | Estructura en apps/ |
| Implementar adaptadores | PrismaTaskRepository |
| Compose schema | Script funcionando |
| Integrar módulos | Auth + Tasks |
| Páginas específicas | Según requisitos cliente |
| Deploy staging | Railway + Vercel |
| Tests E2E | Playwright básico |

**Criterios de aceptación:**
- [ ] App funciona en staging
- [ ] compose-schema genera schema válido
- [ ] Tiempo de setup < 1 día
- [ ] Cliente puede probar la app

### Fase 5: Iteración (Semana 11+)

**Objetivo:** Refinar basado en feedback y expandir.

| Tarea | Prioridad |
|-------|-----------|
| Incorporar feedback del piloto | Alta |
| Segundo módulo (files o projects) | Alta |
| Configurar Changesets | Media |
| CI/CD completo | Media |
| Segundo cliente | Media |
| Documentación completa | Media |

---

## 9. Checklist de Verificación Pre-Desarrollo

Antes de comenzar a desarrollar, verificar:

### Infraestructura
- [ ] Repositorio creado en GitHub/GitLab
- [ ] Acceso configurado para el equipo
- [ ] Supabase proyecto creado
- [ ] Vercel/Railway accounts listos
- [ ] Dominio de npm privado configurado (si aplica)

### Decisiones técnicas confirmadas
- [ ] Node.js versión: 20.x LTS
- [ ] Package manager: pnpm 8.x
- [ ] React: 18.x con TypeScript
- [ ] State management: React Query (TanStack Query)
- [ ] Styling: Tailwind CSS + CSS Variables
- [ ] Testing: Vitest + React Testing Library + Playwright

### Equipo
- [ ] Roles asignados (Lead, Backend, Frontend, DevOps)
- [ ] Sesión de kick-off realizada
- [ ] Documento de arquitectura revisado por todos
- [ ] Convenciones de código documentadas

---

## 10. Glosario

| Término | Definición |
|---------|------------|
| **Módulo** | Unidad de funcionalidad reutilizable (ej: tasks, auth, files) |
| **Módulo Full** | Módulo con api/, client/ y ui/ |
| **Módulo Slim** | Módulo solo con api/ y client/ |
| **Puerto** | Interfaz que define un contrato (ej: TaskRepository) |
| **Adaptador** | Implementación concreta de un puerto (ej: PrismaTaskRepository) |
| **Package** | Paquete npm dentro del monorepo |
| **App** | Aplicación desplegable para un cliente específico |
| **compose-schema** | Script que combina fragmentos Prisma en un schema único |

---

## 11. Referencias

- [Turborepo Documentation](https://turbo.build/repo/docs)
- [pnpm Workspaces](https://pnpm.io/workspaces)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Supabase Documentation](https://supabase.com/docs)
- [TanStack Query](https://tanstack.com/query/latest)
- [Zod](https://zod.dev)
- [Changesets](https://github.com/changesets/changesets)

---

**Documento elaborado para KameleonLabs**
**Última actualización:** Diciembre 2024
**Versión:** 1.0