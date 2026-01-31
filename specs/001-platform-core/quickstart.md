# Kameleon Platform - Quickstart Guide

This guide will help you set up and run the Kameleon Platform locally for development.

## Prerequisites

- **Node.js 18+** (LTS recommended)
- **npm 9+** or **pnpm 8+**
- **PostgreSQL 15+** (or Docker)
- **Redis 7+** (optional, for worker)

## Installation

### 1. Clone and Install Dependencies

```bash
git clone https://github.com/your-org/kameleon-platform.git
cd kameleon-platform
npm install
```

### 2. Set Up Environment Variables

Copy the example environment files:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

Configure the essential variables:

```bash
# apps/api/.env
DATABASE_URL="postgresql://user:password@localhost:5432/kameleon"
JWT_SECRET="your-32-character-secret-key-here"
REDIS_URL="redis://localhost:6379" # Optional

# apps/web/.env
NEXT_PUBLIC_API_URL="http://localhost:3001"
```

### 3. Set Up Database

```bash
# Run database migrations
npm run db:migrate

# Seed initial data (optional)
npm run db:seed
```

### 4. Start Development Servers

```bash
# Start all services (recommended)
npm run dev

# Or start individually:
npm run dev --workspace=@kameleon/api    # API on :3001
npm run dev --workspace=@kameleon/web    # Web on :3000
npm run dev --workspace=@kameleon/worker # Worker
```

## Quick Verification

### Access the Web App

1. Open [http://localhost:3000](http://localhost:3000)
2. Create a new tenant or sign up
3. Access your tenant at `http://your-tenant.localhost:3000`

### API Health Check

```bash
curl http://localhost:3001/health
# Expected: {"status":"ok"}
```

### Run Tests

```bash
# Unit tests
npm run test

# Integration tests (requires database)
npm run test:integration
```

## Project Structure

```
kameleon-platform/
├── apps/
│   ├── api/          # tRPC API server
│   ├── web/          # Next.js frontend
│   └── worker/       # Background job processor
├── packages/
│   ├── db/           # Prisma schema and client
│   ├── platform-types/    # Shared TypeScript types
│   ├── platform-authz/    # Authorization utilities
│   └── platform-audit/    # Audit event system
└── specs/            # Architecture specifications
```

## Common Tasks

### Create a New Migration

```bash
npm run db:migrate:dev -- --name your_migration_name
```

### Generate Prisma Client

```bash
npm run db:generate
```

### Type Check All Packages

```bash
npm run typecheck
```

### Lint and Format

```bash
npm run lint
npm run format
```

## Multi-Tenant Development

For subdomain-based tenant access, add entries to your hosts file:

```bash
# /etc/hosts (macOS/Linux) or C:\Windows\System32\drivers\etc\hosts (Windows)
127.0.0.1 demo.localhost
127.0.0.1 test.localhost
```

Then access:

- `http://demo.localhost:3000` - Demo tenant
- `http://test.localhost:3000` - Test tenant

## Troubleshooting

### Database Connection Issues

```bash
# Check PostgreSQL is running
docker ps | grep postgres
# Or
psql -U postgres -c "SELECT 1"
```

### Port Already in Use

```bash
# Find process using port 3001
lsof -i :3001
# Kill if needed
kill -9 <PID>
```

### Clear Node Modules

```bash
rm -rf node_modules
rm -rf apps/*/node_modules
rm -rf packages/*/node_modules
npm install
```

## Next Steps

- Read the [Architecture Overview](./spec.md)
- Explore [API Contracts](./contracts/)
- Review [Checklists](./checklists/) for best practices

---

**Last Updated**: 2025-12-12
