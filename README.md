# Kameleon Platform

> 🎭 Plataforma modular multi-tenant para desarrollo ágil de aplicaciones empresariales

[![CI](https://github.com/ralabarta/kameleon-platform/workflows/CI/badge.svg)](https://github.com/ralabarta/kameleon-platform/actions)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](https://www.typescriptlang.org/)
[![pnpm](https://img.shields.io/badge/pnpm-8.x-orange)](https://pnpm.io/)
[![Turbo](https://img.shields.io/badge/Turbo-2.x-blueviolet)](https://turbo.build/)

## 🎯 Objetivo

Kameleon Platform es una plataforma modular diseñada para maximizar la reutilización de código mientras se mantiene la flexibilidad de personalización por cliente. Combina:

- ✅ **Backend reutilizable** con módulos independientes
- ✅ **Cliente SDK** tipado y type-safe
- ✅ **Componentes UI** componibles sin páginas completas
- ✅ **Arquitectura hexagonal** con inversión de dependencias

## 🏗️ Arquitectura

El proyecto sigue una arquitectura modular basada en:

- **Monorepo** con pnpm workspaces + TurboRepo
- **Módulos Full**: con API + Client + UI (ej: auth, tasks, files)
- **Módulos Slim**: solo API + Client (ej: logs, audit)
- **Paquetes compartidos** transversales
- **Design system** base con theming

```
┌─────────────────────────────────────────────────────┐
│              APLICACIÓN CLIENTE                     │
│  Páginas específicas (composición de componentes)  │
├─────────────────────────────────────────────────────┤
│                 CAPA DE MÓDULOS                      │
│  ┌──────┐  ┌──────┐  ┌──────┐  ┌──────┐           │
│  │Tasks │  │Auth  │  │Files │  │Logs  │           │
│  │(full)│  │(full)│  │(full)│  │(slim)│           │
│  └──────┘  └──────┘  └──────┘  └──────┘           │
├─────────────────────────────────────────────────────┤
│              CAPA COMPARTIDA                         │
│  ┌────────┐  ┌────────┐  ┌────────┐               │
│  │ui-core │  │api-utils│  │api-client│             │
│  └────────┘  └────────┘  └────────┘               │
└─────────────────────────────────────────────────────┘
```

## 🚀 Quick Start

### Prerrequisitos

- Node.js 20+ ([nvm](https://github.com/nvm-sh/nvm) recomendado)
- pnpm 8+

```bash
# Instalar pnpm
npm install -g pnpm

# Clonar repositorio
git clone https://github.com/ralabarta/kameleon-platform.git
cd kameleon-platform

# Instalar dependencias
pnpm install

# Build todos los paquetes
pnpm build

# Verificar tipos
pnpm typecheck

# Ejecutar linting
pnpm lint
```

## 📦 Paquetes

### Paquetes Compartidos

| Paquete | Build | Descripción |
|---------|-------|-------------|
| [`@org/types`](./packages/shared/types) | ✅ 2.35 KB | Tipos TypeScript compartidos |
| [`@org/api-utils`](./packages/shared/api-utils) | ✅ 7.79 KB | Utilidades backend (middleware, errores, validación) |
| [`@org/api-client`](./packages/shared/api-client) | ✅ 6.33 KB | Cliente HTTP con retry y ApiError |
| [`@org/feature-flags`](./packages/shared/feature-flags) | ✅ 2.41 KB | Feature toggles para React |
| [`@org/testing`](./packages/shared/testing) | ✅ 2.80 KB | Factories y utilidades de testing |
| [`@org/ui-core`](./packages/ui-core) | ✅ 30.53 KB | Design system con 12 componentes |

### UI Core Components

El sistema de diseño incluye:

- **Form Controls**: Button, Input, Textarea, Select, IconButton
- **Feedback**: Alert, Badge, Spinner, Skeleton, EmptyState
- **Layout**: Card, Modal
- **Theming**: ThemeProvider con CSS variables

## 📁 Estructura del Proyecto

```
kameleon-platform/
├── apps/                          # Aplicaciones cliente-específicas
│   └── .gitkeep
│
├── packages/                       # Paquetes del monorepo
│   ├── shared/                     # Paquetes transversales
│   │   ├── types/                  # @org/types
│   │   ├── api-utils/              # @org/api-utils
│   │   ├── api-client/             # @org/api-client
│   │   ├── feature-flags/          # @org/feature-flags
│   │   └── testing/                # @org/testing
│   │
│   └── ui-core/                    # @org/ui-core (Design System)
│       ├── components/             # Componentes React
│       ├── theme/                  # Sistema de theming
│       └── utils/                  # Utilidades (cn, etc)
│
├── tools/                          # Scripts de desarrollo
│   ├── compose-schema.js           # Composición de schemas Prisma
│   └── generate-client.js          # Generación de clientes OpenAPI
│
├── docs/                           # Documentación adicional
│
├── .github/workflows/              # CI/CD
│   ├── ci.yml                      # Lint, test, build
│   └── release.yml                 # Releases con Changesets
│
└── kameleon-platform-architecture.md  # Arquitectura detallada
```

## 🛠️ Scripts Disponibles

| Comando | Descripción |
|---------|-------------|
| `pnpm dev` | Modo desarrollo con hot reload |
| `pnpm build` | Build de producción de todos los paquetes |
| `pnpm lint` | Linting con ESLint |
| `pnpm lint:fix` | Fix automático de issues de linting |
| `pnpm typecheck` | Verificación de tipos TypeScript |
| `pnpm test` | Ejecutar tests con Vitest |
| `pnpm test:watch` | Tests en modo watch |
| `pnpm format` | Formatear código con Prettier |
| `pnpm format:check` | Verificar formato sin modificar |
| `pnpm clean` | Limpiar builds y cache |
| `pnpm changeset` | Crear un changeset para releases |

## 📖 Documentación

### Guías de Desarrollo

- 📐 [**Arquitectura Completa**](./kameleon-platform-architecture.md) - Visión general, principios y patrones
- 🔧 [**Setup del Repositorio**](./01-SETUP-REPOSITORIO.md) - Configuración inicial paso a paso
- 🧩 [**Crear Módulo**](./02-CREAR-MODULO.md) - Guía para nuevos módulos
- 🚀 [**Crear Aplicación**](./03-CREAR-APLICACION.md) - Deploy de apps cliente

### Roadmap

| Fase | Estado | Descripción |
|------|--------|-------------|
| **Fase 0: Fundamentos** | ✅ Completo | Monorepo, TypeScript, ESLint, CI/CD |
| **Fase 1: UI Core** | ✅ Completo | Design system con 12 componentes |
| **Fase 2: Auth** | ⏳ Pendiente | Módulo de autenticación (Supabase) |
| **Fase 3: Tasks** | ⏳ Pendiente | Módulo de gestión de tareas |
| **Fase 4: Primera App** | ⏳ Pendiente | Validación en producción |

## 🧩 Principios Fundamentales

1. **Inversión de Dependencias**: Los módulos definen puertos (interfaces), las apps proveen adaptadores
2. **Manejo Centralizado de Errores**: Un único formato de error y punto de manejo
3. **Tipos como Contrato**: Zod genera tipos TypeScript + OpenAPI
4. **Composición sobre Herencia**: Componentes UI como bloques, páginas como composición
5. **Fail-fast en Dev, Fail-safe en Prod**: Validación estricta en desarrollo, degradación graceful en producción

## 🔐 Tech Stack

- **Runtime**: Node.js 20 LTS
- **Package Manager**: pnpm 8.x
- **Monorepo**: TurboRepo 2.x
- **Language**: TypeScript 5.3
- **Frontend**: React 18 + Tailwind CSS
- **Backend**: Express + Zod + Prisma
- **Testing**: Vitest + React Testing Library
- **CI/CD**: GitHub Actions
- **Linting**: ESLint 9 (Flat Config)
- **Formatting**: Prettier
- **Releases**: Changesets

## 🤝 Contribuir

Este es un repositorio privado de KameleonLabs. Para contribuir:

1. Crear una rama desde `develop`
2. Implementar cambios siguiendo las guías
3. Ejecutar `pnpm changeset` para documentar cambios
4. Crear Pull Request hacia `develop`
5. Esperar aprobación de code review

## 📝 License

Copyright © 2024 KameleonLabs. All rights reserved.

---

**Construido con ❤️ por el equipo de KameleonLabs**
