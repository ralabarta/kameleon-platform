# @org/auth-api

Backend API for authentication module - KameleonLabs Platform

## Overview

This package provides a complete authentication system with:
- **AuthService** - Core business logic
- **Express routes** - REST API endpoints
- **Middleware** - Authentication & authorization
- **Auth providers** - Local (bcrypt+JWT) and Supabase support
- **Repository pattern** - Database abstraction
- **Type-safe** - Full TypeScript support

## Installation

```bash
pnpm add @org/auth-api
```

## Quick Start

### 1. Setup Router

```typescript
import express from 'express';
import { createAuthRouter } from '@org/auth-api';
import { PrismaUserRepository } from './repositories/prisma-user-repository';
import { getDatabase } from '@org/database';

const app = express();
app.use(express.json());

// Create auth router
const authRouter = createAuthRouter({
  repository: new PrismaUserRepository(getDatabase()),
  authProviderConfig: {
    provider: 'local',
    jwtSecret: process.env.JWT_SECRET,
    jwtExpiresIn: '1h',
    refreshTokenExpiresIn: '7d',
  },
  requireEmailVerification: false,
});

app.use('/api/auth', authRouter);

app.listen(3000);
```

### 2. Implement Repository

You must implement the `UserRepository` interface:

```typescript
import { UserRepository } from '@org/auth-api';
import { PrismaClient } from '@prisma/client';

export class PrismaUserRepository implements UserRepository {
  constructor(private db: PrismaClient) {}

  async findById(id: string) {
    return this.db.user.findUnique({ where: { id } });
  }

  async findByEmail(email: string) {
    return this.db.user.findUnique({ where: { email } });
  }

  async findByIdWithProfile(id: string) {
    return this.db.user.findUnique({
      where: { id },
      include: { profile: true },
    });
  }

  async findPasswordHash(id: string) {
    const user = await this.db.user.findUnique({
      where: { id },
      select: { passwordHash: true },
    });
    return user?.passwordHash || null;
  }

  async create(data: CreateUserData) {
    return this.db.user.create({ data });
  }

  async updatePassword(id: string, passwordHash: string) {
    await this.db.user.update({
      where: { id },
      data: { passwordHash },
    });
  }

  // ... implement other methods
}
```

### 3. Protect Routes

```typescript
import { authenticate, authorize } from '@org/auth-api';
import { LocalAuthProvider } from '@org/auth-api';

const authProvider = new LocalAuthProvider({
  provider: 'local',
  jwtSecret: process.env.JWT_SECRET,
});

// Protected route
app.get('/api/profile',
  authenticate(authProvider),
  (req, res) => {
    res.json({ user: req.user });
  }
);

// Admin only route
app.get('/api/admin',
  authenticate(authProvider),
  authorize(['admin']),
  (req, res) => {
    res.json({ message: 'Admin area' });
  }
);
```

## API Endpoints

The `createAuthRouter` function provides these endpoints:

### Public Endpoints

#### POST /register
Register a new user.

```typescript
// Request
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123",
  "firstName": "John",
  "lastName": "Doe"
}

// Response (201 Created)
{
  "user": {
    "id": "user_123",
    "email": "user@example.com",
    "emailVerified": false,
    "profile": {
      "firstName": "John",
      "lastName": "Doe",
      "displayName": "John Doe"
    }
  },
  "accessToken": "eyJhbGc...",
  "refreshToken": "eyJhbGc...",
  "expiresIn": 3600
}
```

#### POST /login
Sign in with email and password.

```typescript
// Request
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123",
  "rememberMe": true
}

// Response (200 OK)
{
  "user": { /* UserWithProfile */ },
  "accessToken": "eyJhbGc...",
  "refreshToken": "eyJhbGc...",
  "expiresIn": 3600
}
```

#### POST /forgot-password
Request password reset email.

```typescript
// Request
POST /api/auth/forgot-password
Content-Type: application/json

{
  "email": "user@example.com"
}

// Response (200 OK)
{
  "message": "If the email exists, a reset link has been sent"
}
```

#### POST /reset-password
Reset password with token.

```typescript
// Request
POST /api/auth/reset-password
Content-Type: application/json

{
  "token": "reset-token-123",
  "password": "NewSecurePass123",
  "confirmPassword": "NewSecurePass123"
}

// Response (200 OK)
{
  "message": "Password has been reset successfully"
}
```

#### POST /refresh
Refresh access token.

```typescript
// Request
POST /api/auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJhbGc..."
}

// Response (200 OK)
{
  "user": { /* UserWithProfile */ },
  "accessToken": "new-token",
  "refreshToken": "new-refresh-token",
  "expiresIn": 3600
}
```

### Protected Endpoints

Require `Authorization: Bearer <token>` header.

#### POST /logout
Sign out (invalidate token).

```typescript
// Request
POST /api/auth/logout
Authorization: Bearer eyJhbGc...

// Response (200 OK)
{
  "message": "Logged out successfully"
}
```

#### GET /me
Get current user profile.

```typescript
// Request
GET /api/auth/me
Authorization: Bearer eyJhbGc...

// Response (200 OK)
{
  "id": "user_123",
  "email": "user@example.com",
  "emailVerified": true,
  "profile": {
    "firstName": "John",
    "lastName": "Doe",
    // ...
  }
}
```

#### PATCH /me
Update current user profile.

```typescript
// Request
PATCH /api/auth/me
Authorization: Bearer eyJhbGc...
Content-Type: application/json

{
  "firstName": "Jane",
  "phone": "+1234567890",
  "timezone": "America/New_York"
}

// Response (200 OK)
{
  "id": "user_123",
  "email": "user@example.com",
  "profile": {
    "firstName": "Jane",
    "phone": "+1234567890",
    // ...
  }
}
```

#### POST /me/change-password
Change password (requires current password).

```typescript
// Request
POST /api/auth/me/change-password
Authorization: Bearer eyJhbGc...
Content-Type: application/json

{
  "currentPassword": "OldPass123",
  "newPassword": "NewPass456",
  "confirmPassword": "NewPass456"
}

// Response (200 OK)
{
  "message": "Password changed successfully"
}
```

## Architecture

This package follows **Hexagonal Architecture** (Ports and Adapters):

```
┌─────────────────────────────────────────┐
│           Express Routes                │
│         (auth.routes.ts)                │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│          AuthService                     │
│      (Business Logic)                    │
└──┬──────────────────────────────────┬───┘
   │                                  │
   ▼                                  ▼
┌────────────────┐          ┌────────────────┐
│  AuthProvider  │          │ UserRepository │
│   (Port)       │          │    (Port)      │
└────┬───────────┘          └────┬───────────┘
     │                           │
     ▼                           ▼
┌────────────────┐          ┌────────────────┐
│ LocalAuthProvider│        │PrismaUserRepo  │
│ (Adapter)      │          │  (Adapter)     │
└────────────────┘          └────────────────┘
```

### Ports (Interfaces)

**AuthProvider:**
- `signUp()`, `signIn()`, `signOut()`
- `verifyToken()`, `refreshToken()`
- `hashPassword()`, `comparePassword()`
- `sendPasswordReset()`, `resetPassword()`

**UserRepository:**
- `findById()`, `findByEmail()`
- `create()`, `updatePassword()`
- `createProfile()`, `updateProfile()`

### Adapters (Implementations)

**LocalAuthProvider:**
- Uses `bcrypt` for password hashing
- Uses `jsonwebtoken` for JWT tokens
- In-memory token invalidation (dev only)

**Your Implementation:**
- You provide `UserRepository` implementation
- Can use Prisma, TypeORM, or any ORM

## AuthService

The core business logic service.

### Usage

```typescript
import { AuthService, LocalAuthProvider } from '@org/auth-api';

const authService = new AuthService(userRepository, {
  authProvider: new LocalAuthProvider({
    provider: 'local',
    jwtSecret: 'your-secret-key-min-32-chars',
  }),
  requireEmailVerification: false,
});

// Sign up
const result = await authService.signUp({
  email: 'user@example.com',
  password: 'SecurePass123',
  firstName: 'John',
});

// Sign in
const result = await authService.signIn({
  email: 'user@example.com',
  password: 'SecurePass123',
});

// Get current user
const user = await authService.getCurrentUser(token);

// Update profile
const updated = await authService.updateProfile(userId, {
  firstName: 'Jane',
});

// Change password (now validates current password!)
await authService.changePassword(
  userId,
  'OldPass123',
  'NewPass456'
);
```

## Middleware

### authenticate()

Verifies JWT token and attaches user to request.

```typescript
import { authenticate } from '@org/auth-api';

// Required authentication
app.get('/protected',
  authenticate(authProvider),
  (req, res) => {
    console.log(req.user); // AuthClaims
    console.log(req.token); // JWT token
  }
);

// Optional authentication
app.get('/maybe-protected',
  authenticate(authProvider, { optional: true }),
  (req, res) => {
    if (req.user) {
      // User is logged in
    } else {
      // Anonymous user
    }
  }
);
```

### authorize()

Checks user has required roles.

```typescript
import { authorize } from '@org/auth-api';

// Admin only
app.delete('/admin/users/:id',
  authenticate(authProvider),
  authorize(['admin']),
  (req, res) => {
    // Only admins reach here
  }
);

// Multiple roles
app.get('/moderator/reports',
  authenticate(authProvider),
  authorize(['admin', 'moderator']),
  (req, res) => {
    // Admins OR moderators
  }
);
```

### requireEmailVerified()

Ensures user has verified their email.

```typescript
import { requireEmailVerified } from '@org/auth-api';

app.post('/api/sensitive',
  authenticate(authProvider),
  requireEmailVerified(),
  (req, res) => {
    // Only verified users
  }
);
```

## Error Handling

The package exports domain-specific errors:

```typescript
import {
  UserNotFoundError,
  InvalidCredentialsError,
  EmailAlreadyExistsError,
  EmailNotVerifiedError,
  InvalidTokenError,
  TokenExpiredError,
  PasswordTooWeakError,
  IncorrectPasswordError,
  SessionExpiredError,
} from '@org/auth-api';

try {
  await authService.signIn(dto);
} catch (error) {
  if (error instanceof InvalidCredentialsError) {
    // Handle wrong password
  } else if (error instanceof EmailNotVerifiedError) {
    // Handle unverified email
  }
}
```

### Error Response Format

All errors follow this format:

```json
{
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "Invalid email or password",
    "statusCode": 401
  }
}
```

## Authentication Providers

### LocalAuthProvider

Default provider using bcrypt + JWT.

```typescript
import { LocalAuthProvider } from '@org/auth-api';

const provider = new LocalAuthProvider({
  provider: 'local',
  jwtSecret: process.env.JWT_SECRET || 'min-32-chars-secret',
  jwtExpiresIn: '1h',              // Access token TTL
  refreshTokenExpiresIn: '7d',     // Refresh token TTL
});
```

**Configuration:**
- `jwtSecret` - **Required**, minimum 32 characters
- `jwtExpiresIn` - Format: `1h`, `30m`, `7d`, `120s`
- `refreshTokenExpiresIn` - Same format

**Security Notes:**
- Password hashing: bcrypt with 10 salt rounds
- Token invalidation: In-memory (dev), use Redis in production
- Password reset tokens: 1 hour expiry
- Email verification tokens: 24 hours expiry

### Supabase Provider (Future)

```typescript
// Not yet implemented
const provider = new SupabaseAuthProvider({
  provider: 'supabase',
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY,
});
```

## Testing

### Unit Tests

Tests are included for all core functionality:

```bash
# Run tests
pnpm test

# Watch mode
pnpm test:watch

# Coverage
pnpm test -- --coverage
```

### Test Files

- `local-auth.spec.ts` - Provider tests (20+ tests)
- `auth.service.spec.ts` - Service tests (15+ tests)
- `schemas.spec.ts` - Validation tests (50+ tests)

### Mocking

```typescript
import { vi } from 'vitest';
import type { UserRepository } from '@org/auth-api';

const mockRepository: UserRepository = {
  findById: vi.fn(),
  findByEmail: vi.fn(),
  // ... mock all methods
};
```

## Security

### Password Security

✅ **Implemented:**
- Bcrypt hashing with 10 salt rounds
- Password strength validation (8+ chars, uppercase, lowercase, number)
- Maximum 72 characters (bcrypt limit)
- Current password verification on change
- Password not logged or exposed

### Token Security

✅ **Implemented:**
- JWT with HS256 algorithm
- Token invalidation on logout
- Refresh token rotation
- Expired token detection

⚠️ **Development Only:**
- In-memory token store
- Use Redis/database in production

### Best Practices

1. **Environment Variables:**
```bash
JWT_SECRET=your-random-secret-min-32-characters
JWT_EXPIRES_IN=1h
REFRESH_TOKEN_EXPIRES_IN=7d
NODE_ENV=production
```

2. **HTTPS Only:**
Always use HTTPS in production for token transmission.

3. **Rate Limiting:**
```typescript
import rateLimit from 'express-rate-limit';

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests
  message: 'Too many login attempts',
});

app.use('/api/auth/login', authLimiter);
```

4. **CORS:**
```typescript
import cors from 'cors';

app.use(cors({
  origin: process.env.FRONTEND_URL,
  credentials: true,
}));
```

## Configuration

### AuthServiceConfig

```typescript
interface AuthServiceConfig {
  authProvider?: AuthProvider;          // Custom provider
  authProviderConfig?: AuthProviderConfig; // Or config for default
  requireEmailVerification?: boolean;   // Default: false
}
```

### AuthProviderConfig

```typescript
interface AuthProviderConfig {
  provider: 'local' | 'supabase';

  // Local provider
  jwtSecret?: string;
  jwtExpiresIn?: string;
  refreshTokenExpiresIn?: string;

  // Supabase provider (future)
  supabaseUrl?: string;
  supabaseAnonKey?: string;
}
```

## Examples

### Complete Express App

```typescript
import express from 'express';
import { createAuthRouter, authenticate, authorize } from '@org/auth-api';
import { PrismaUserRepository } from './repositories';
import { getDatabase } from '@org/database';

const app = express();
app.use(express.json());

// Auth router
const authRouter = createAuthRouter({
  repository: new PrismaUserRepository(getDatabase()),
  authProviderConfig: {
    provider: 'local',
    jwtSecret: process.env.JWT_SECRET,
  },
});

app.use('/api/auth', authRouter);

// Protected routes
app.get('/api/profile',
  authenticate(authProvider),
  (req, res) => {
    res.json(req.user);
  }
);

// Admin routes
app.get('/api/admin/users',
  authenticate(authProvider),
  authorize(['admin']),
  async (req, res) => {
    // Admin only
  }
);

app.listen(3000, () => {
  console.log('Server running on port 3000');
});
```

### Custom Repository

See the [Repository Implementation Guide](#2-implement-repository) above.

## API Reference

### Exports

**Router:**
- `createAuthRouter(config: AuthRouterConfig): Router`

**Service:**
- `AuthService`

**Providers:**
- `LocalAuthProvider`

**Middleware:**
- `authenticate(provider, options?): RequestHandler`
- `createAuthenticateMiddleware(provider): Function`
- `authorize(roles: UserRole[]): RequestHandler`
- `requireEmailVerified(): RequestHandler`

**Errors:**
- All domain error classes (11 errors)

**Ports:**
- `AuthProvider` interface
- `UserRepository` interface
- `SessionRepository` interface

## Troubleshooting

### "JWT secret should be at least 32 characters"

Set a proper secret:
```bash
JWT_SECRET=$(openssl rand -base64 32)
```

### "Token has been invalidated"

This is expected after logout. User must login again.

### "Prisma Client not found"

Install and generate Prisma client:
```bash
pnpm db:generate
```

### Tests failing

Ensure all dependencies are installed:
```bash
pnpm install
pnpm test
```

## License

Proprietary - KameleonLabs Platform

## Support

For issues or questions, contact the platform team or check the main repository documentation.
