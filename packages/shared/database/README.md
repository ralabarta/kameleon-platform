# @org/database

Database client package with dual SQLite/PostgreSQL support for KameleonLabs Platform.

## Overview

This package provides a unified Prisma-based database client that works seamlessly with:
- **SQLite** for local development
- **PostgreSQL (Supabase)** for production

## Installation

```bash
pnpm add @org/database
```

## Usage

### Basic Usage

```typescript
import { getDatabase } from '@org/database';

const db = getDatabase();

// Query users
const users = await db.user.findMany();

// Create user with profile
const user = await db.user.create({
  data: {
    email: 'user@example.com',
    passwordHash: 'hashed-password',
    profile: {
      create: {
        firstName: 'John',
        lastName: 'Doe',
        displayName: 'John Doe',
      },
    },
  },
  include: {
    profile: true,
  },
});
```

### Singleton Pattern

The package uses a singleton pattern for the database client:

```typescript
import { getDatabase, disconnectDatabase } from '@org/database';

// Get singleton instance
const db = getDatabase();

// On application shutdown
await disconnectDatabase();
```

### Custom Configuration

For testing or custom scenarios:

```typescript
import { createDatabaseClient } from '@org/database';

// Create custom client
const db = createDatabaseClient({
  url: 'postgresql://...',
  log: true, // Enable query logging
});
```

## Database Schema

### Models

#### User
Core authentication entity:
```typescript
{
  id: string;           // CUID
  email: string;        // Unique
  passwordHash: string | null;
  emailVerified: boolean;
  lastSignIn: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
```

#### UserProfile
Extended user information (Odoo res.partner style):
```typescript
{
  id: string;
  userId: string;       // One-to-one with User

  // Personal
  firstName: string | null;
  lastName: string | null;
  displayName: string | null;
  avatarUrl: string | null;

  // Contact
  phone: string | null;
  mobile: string | null;

  // Professional
  title: string | null;
  jobTitle: string | null;
  department: string | null;
  companyId: string | null;

  // Preferences
  timezone: string;     // Default: UTC
  language: string;     // Default: es
  signature: string | null;
  preferences: string | null; // JSON as string

  createdAt: Date;
  updatedAt: Date;
}
```

#### Company
Multi-tenant support:
```typescript
{
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  website: string | null;
  vat: string | null;   // Tax ID
  address: string | null; // JSON as string
  logoUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}
```

#### UserSession
Session management:
```typescript
{
  id: string;
  userId: string;
  token: string;        // Unique
  userAgent: string | null;
  ipAddress: string | null;
  expiresAt: Date;
  createdAt: Date;
}
```

#### UserRole
Role-Based Access Control:
```typescript
{
  id: string;
  userId: string;
  role: string;
  scope: string | null;
  // Unique constraint: [userId, role, scope]
}
```

## Development

### Setup

```bash
# Install dependencies
pnpm install

# Generate Prisma client
pnpm db:generate

# Push schema to database (SQLite)
pnpm db:push

# Open Prisma Studio (GUI)
pnpm db:studio
```

### Build

```bash
pnpm build
```

### Typecheck

```bash
pnpm typecheck
```

## Migration to PostgreSQL (Production)

This package is designed to work with both SQLite (development) and PostgreSQL (production via Supabase).

### Step 1: Update Prisma Schema

For production deployment, update `prisma/schema.prisma`:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
  output   = "../src/generated/client"
}
```

### Step 2: Update JSON Fields

Change JSON fields from `String` to `Json` type:

```prisma
model UserProfile {
  // ...
  preferences Json?  // Was: String?
}

model Company {
  // ...
  address Json?  // Was: String?
}
```

### Step 3: Environment Variables

Set the `DATABASE_URL` in your environment:

```bash
# Development (SQLite)
DATABASE_URL="file:./dev.db"

# Production (Supabase PostgreSQL)
DATABASE_URL="postgresql://user:password@host:5432/database?schema=public"
```

### Step 4: Migration

```bash
# Create migration
pnpm prisma migrate dev --name init

# Apply to production
pnpm prisma migrate deploy
```

## Important Notes

### SQLite Limitations

When using SQLite (development):
- **JSON fields** are stored as strings
- **Timezone support** is limited
- **Concurrent writes** may be slower

These limitations don't affect PostgreSQL (production).

### Type Safety

The package exports TypeScript types for all models:

```typescript
import type { User, UserProfile, Company } from '@org/database';

function processUser(user: User) {
  // Type-safe!
}
```

### Cascading Deletes

All relations use `CASCADE` delete:
- Deleting a `User` deletes associated `UserProfile`, `UserSession`, and `UserRole`
- This ensures data consistency

## API Reference

### Functions

#### `getDatabase(): DatabaseClient`
Returns the singleton Prisma client instance.

#### `createDatabaseClient(config?: DatabaseConfig): DatabaseClient`
Creates a new Prisma client with custom configuration.

**Parameters:**
- `config.url?: string` - Override DATABASE_URL
- `config.log?: boolean` - Enable/disable query logging

#### `disconnectDatabase(): Promise<void>`
Disconnects the singleton client. Call on application shutdown.

#### `resetDatabaseInstance(): void`
Resets the singleton instance. Useful for testing.

### Types

```typescript
export type DatabaseClient = PrismaClient;

export interface DatabaseConfig {
  url?: string;
  log?: boolean;
}

export type User = { /* ... */ };
export type UserProfile = { /* ... */ };
export type Company = { /* ... */ };
export type UserSession = { /* ... */ };
export type UserRole = { /* ... */ };
```

## Examples

### Create User with Profile and Roles

```typescript
const user = await db.user.create({
  data: {
    email: 'admin@example.com',
    passwordHash: await hashPassword('secure-password'),
    emailVerified: true,
    profile: {
      create: {
        firstName: 'Admin',
        lastName: 'User',
        displayName: 'Admin',
        timezone: 'America/New_York',
        language: 'en',
      },
    },
    roles: {
      create: [
        { role: 'admin', scope: null },
        { role: 'user', scope: null },
      ],
    },
  },
  include: {
    profile: true,
    roles: true,
  },
});
```

### Query Users with Relations

```typescript
const users = await db.user.findMany({
  where: {
    emailVerified: true,
  },
  include: {
    profile: {
      include: {
        company: true,
      },
    },
    roles: true,
    sessions: {
      where: {
        expiresAt: {
          gt: new Date(),
        },
      },
    },
  },
  orderBy: {
    createdAt: 'desc',
  },
});
```

### Session Management

```typescript
// Create session
const session = await db.userSession.create({
  data: {
    userId: user.id,
    token: generateToken(),
    userAgent: req.headers['user-agent'],
    ipAddress: req.ip,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
  },
});

// Clean up expired sessions
const deleted = await db.userSession.deleteMany({
  where: {
    expiresAt: {
      lt: new Date(),
    },
  },
});
```

### Company Association

```typescript
// Create company
const company = await db.company.create({
  data: {
    name: 'Acme Corporation',
    email: 'info@acme.com',
    website: 'https://acme.com',
    vat: 'US123456789',
    address: JSON.stringify({
      street: '123 Main St',
      city: 'New York',
      state: 'NY',
      zip: '10001',
      country: 'US',
    }),
  },
});

// Associate user with company
await db.userProfile.update({
  where: { userId: user.id },
  data: {
    companyId: company.id,
    jobTitle: 'Software Engineer',
    department: 'Engineering',
  },
});
```

## Troubleshooting

### Prisma Client Not Found

If you see "Prisma Client not found", run:

```bash
pnpm db:generate
```

### SQLite Database Locked

If you encounter database locking issues in development:
1. Close Prisma Studio if open
2. Ensure no other processes are using the database
3. Consider increasing timeout in Prisma schema

### Migration Issues

If migrations fail:

```bash
# Reset database (development only - destroys data!)
pnpm prisma migrate reset

# Regenerate client
pnpm db:generate
```

## License

Proprietary - KameleonLabs Platform

## Support

For issues or questions, contact the platform team or check the main repository documentation.
