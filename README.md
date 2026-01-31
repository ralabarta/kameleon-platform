# Kameleon Platform

Multi-tenant SaaS platform with RBAC, modular architecture, and comprehensive audit logging.

## Features

- 🏢 **Multi-Tenant**: Complete tenant isolation with subdomain routing
- 🔐 **Authentication**: Pluggable auth with Better Auth
- 🛡️ **RBAC**: Role-based access control with scopes (own/all/team)
- 🧩 **Modular**: Enable/disable modules per tenant
- 📊 **Audit Trail**: Comprehensive audit logging for compliance
- 🔄 **Background Jobs**: BullMQ worker for async processing
- 📁 **File Storage**: Supabase Storage integration

## Tech Stack

- **Frontend**: Next.js 14+ (App Router), React 18+, TailwindCSS, shadcn/ui
- **Backend**: Express + tRPC, Prisma ORM, Better Auth
- **Database**: PostgreSQL 15+ (via Supabase)
- **Queue**: BullMQ + Redis
- **Monorepo**: Turborepo
- **Language**: TypeScript 5.3+

## Prerequisites

- Node.js 20+ LTS
- pnpm 8+
- Docker & Docker Compose
- Git

## Quick Start

### 1. Clone the repository

```bash
git clone <repository-url>
cd kameleon-platform
```

### 2. Run setup script

```bash
./infra/scripts/setup-local.sh
```

This script will:

- Install dependencies with pnpm
- Start Docker services (Postgres + Redis)
- Copy .env.example files to .env
- Generate Prisma Client
- Run database migrations

### 3. Start development servers

```bash
pnpm dev
```

This will start:

- **Web** (Next.js): http://localhost:3000
- **API** (tRPC): http://localhost:4000
- **Worker** (BullMQ): Background process

### 4. Access the application

- Web App: http://localhost:3000
- Prisma Studio: http://localhost:5555 (run `pnpm db:studio`)

## Project Structure

```
kameleon-platform/
├── apps/
│   ├── web/              # Next.js frontend
│   ├── api/              # tRPC API server
│   └── worker/           # BullMQ worker
├── packages/
│   ├── db/               # Prisma schema & client
│   ├── platform-types/   # Shared types & DTOs
│   ├── platform-tenancy/ # Tenant resolution
│   ├── platform-authz/   # RBAC helpers
│   └── platform-audit/   # Audit logging
├── infra/
│   ├── docker/           # Docker Compose files
│   └── scripts/          # Setup & deployment scripts
└── specs/                # Feature specifications
```

## Available Scripts

### Development

```bash
pnpm dev           # Start all dev servers
pnpm build         # Build all apps
pnpm lint          # Lint all code
pnpm format        # Format code with Prettier
pnpm type-check    # Run TypeScript type checking
```

### Database

```bash
pnpm db:generate   # Generate Prisma Client
pnpm db:migrate    # Run migrations
pnpm db:push       # Push schema changes (dev only)
pnpm db:studio     # Open Prisma Studio
```

### Testing

```bash
pnpm test          # Run all tests
```

### Docker

```bash
# Start services
docker-compose -f infra/docker/docker-compose.yml up -d

# Stop services
docker-compose -f infra/docker/docker-compose.yml down

# View logs
docker-compose -f infra/docker/docker-compose.yml logs -f

# Check status
docker-compose -f infra/docker/docker-compose.yml ps
```

## Environment Variables

Each app has its own `.env.example` file. Copy them to `.env` and update as needed:

- `apps/web/.env` - Next.js frontend config
- `apps/api/.env` - API server config (database, auth, email, etc.)
- `apps/worker/.env` - Worker config

See individual `.env.example` files for required variables.

## Architecture

### Multi-Tenant Isolation

All business data is scoped to a tenant via `tenant_id`. Tenant resolution happens via:

1. **Primary**: Subdomain (`{slug}.kameleon.app`)
2. **Secondary**: `X-Tenant-Slug` header (testing only)

Prisma middleware auto-filters all queries by tenant context.

### Authentication

- Pluggable authentication (Better Auth by default)
- Session-based auth stored in database
- Frontend and backend session synchronization

### Authorization (RBAC)

- Central permission catalog in `packages/platform-types`
- Tenant-scoped roles
- Permission format: `{module}.{resource}.{action}.{scope}`
- Scopes: `own`, `all`, `team` (reserved)

### Modules

- Platform modules (core): Authentication, RBAC, Audit, etc.
- Business modules: Projects, CRM, etc. (enabled per tenant)
- Dynamic UI navigation based on enabled modules

## Documentation

- [Specification](./specs/001-platform-core/spec.md)
- [Implementation Plan](./specs/001-platform-core/plan.md)
- [Data Model](./specs/001-platform-core/data-model.md)
- [Tasks](./specs/001-platform-core/tasks.md)
- [Backend Guidelines](./docs/Agents-BE.md)
- [Frontend Guidelines](./docs/Agents-FE.md)
- [Constitution](/.specify/memory/constitution.md)

## Contributing

See [CLAUDE.md](./CLAUDE.md) for development guidelines and architecture decisions.

## License

Proprietary - All rights reserved
