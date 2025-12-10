# Changelog - @org/auth-api

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.0.1] - 2024-12-09

### Added
- Initial release of auth API package
- **AuthService** - Core authentication business logic:
  - `signUp()` - User registration with profile creation
  - `signIn()` - Email/password authentication
  - `signOut()` - Session invalidation
  - `getCurrentUser()` - Get user from token
  - `refreshToken()` - Renew access tokens
  - `updateProfile()` - Update user profile
  - `changePassword()` - Change password with current password validation
  - `forgotPassword()` - Request password reset
  - `resetPassword()` - Reset password with token
  - `verifyEmail()` - Verify email address

- **Express Router Factory**:
  - `createAuthRouter()` - Configurable Express router
  - 8 REST endpoints (5 public + 3 protected)
  - Automatic validation with Zod schemas
  - Type-safe request handlers
  - Error handling middleware integration

- **Authentication Middleware**:
  - `authenticate()` - JWT verification middleware
  - `createAuthenticateMiddleware()` - Factory for custom configurations
  - Optional authentication support
  - Token extraction from Authorization header
  - Automatic error handling (expired, invalid, malformed tokens)
  - Request augmentation with user claims and token

- **Authorization Middleware**:
  - `authorize()` - Role-based access control (RBAC)
  - `requireEmailVerified()` - Email verification check
  - Flexible role checking (OR logic)
  - Clear error messages

- **LocalAuthProvider** (bcrypt + JWT):
  - Password hashing with bcrypt (10 salt rounds)
  - JWT token generation and verification
  - Access token + refresh token pattern
  - Token invalidation on logout
  - Refresh token rotation for security
  - Password reset token generation (1h expiry)
  - Email verification token generation (24h expiry)
  - Configurable token expiration
  - Parse duration strings (1h, 30m, 7d, 120s)

- **Ports (Hexagonal Architecture)**:
  - `AuthProvider` interface - 11 methods for auth operations
  - `UserRepository` interface - 12 methods for user persistence
  - `SessionRepository` interface - 6 methods for session management
  - Clean abstraction for different backends
  - Easy to swap implementations (local ↔ Supabase)

- **Error Handling** (11 domain errors):
  - `UserNotFoundError` (404)
  - `InvalidCredentialsError` (401)
  - `EmailNotVerifiedError` (403)
  - `UserSuspendedError` (403)
  - `EmailAlreadyExistsError` (409)
  - `InvalidTokenError` (401)
  - `TokenExpiredError` (401)
  - `PasswordTooWeakError` (400)
  - `PasswordsDontMatchError` (400)
  - `IncorrectPasswordError` (401)
  - `SessionExpiredError` (401)
  - Consistent error format with status codes
  - Integration with @org/api-utils error handling

### Security Features
- ✅ **Password hashing**: bcrypt with 10 salt rounds
- ✅ **Current password validation**: changePassword now requires correct current password
- ✅ **Token invalidation**: Logout properly invalidates tokens
- ✅ **Refresh token rotation**: Old refresh tokens invalidated after use
- ✅ **Password strength**: Enforced via Zod schemas
- ✅ **No password leakage**: Passwords never logged or exposed
- ✅ **JWT expiration**: Configurable token TTL
- ✅ **Email verification**: Optional email verification flow
- ⚠️ **Token storage**: In-memory in dev (use Redis in production)

### Testing
- **20+ tests** for LocalAuthProvider:
  - Password hashing and comparison
  - Token generation and verification
  - Token expiration handling
  - Refresh token flow
  - Sign out functionality
  - Configuration parsing

- **15+ tests** for AuthService:
  - Sign up (email duplication, profile creation)
  - Sign in (credentials validation, email verification)
  - **Security tests for changePassword**:
    - Validates current password
    - Rejects incorrect current password
    - Rejects empty passwords
    - Ensures password is hashed before storage
    - Validates order of operations (check before hash)
  - Token refresh
  - Profile updates
  - Password reset flow

- **50+ tests** for Zod schemas:
  - Email validation
  - Password strength validation
  - Phone number validation (E.164)
  - Cross-field validation (password confirmation)
  - All DTOs covered

- Test framework: Vitest
- Mocking: vi.fn() for repositories and providers
- Coverage target: >= 80%

### API Endpoints

**Public:**
- `POST /register` - User registration (201)
- `POST /login` - User login (200)
- `POST /forgot-password` - Request reset (200)
- `POST /reset-password` - Reset with token (200)
- `POST /refresh` - Refresh access token (200)

**Protected:**
- `POST /logout` - Invalidate session (200)
- `GET /me` - Get current user (200)
- `PATCH /me` - Update profile (200)
- `POST /me/change-password` - Change password (200)

### Developer Experience
- Full TypeScript support with strict mode
- Hexagonal architecture (Ports and Adapters)
- Dependency injection ready
- Easy to test with mocks
- Comprehensive JSDoc comments
- Example-rich README
- Type-safe middleware
- Request type augmentation

### Dependencies
- `@org/types` - Base types
- `@org/auth-types` - Auth-specific types
- `@org/api-utils` - API utilities (validation, errors)
- `@org/database` - Database client
- `bcryptjs` - Password hashing
- `jsonwebtoken` - JWT tokens
- `zod` - Runtime validation

### Dev Dependencies
- `express` (peer dependency)
- `vitest` - Testing framework
- `@types/express`, `@types/jsonwebtoken`, `@types/bcryptjs`

### Documentation
- Complete README with:
  - Quick start guide
  - API endpoint reference
  - Architecture diagram
  - Middleware usage
  - Security best practices
  - Configuration options
  - Testing guide
  - Troubleshooting
  - Full examples

### Package Size
- CommonJS: 22KB
- ES Modules: 19KB
- TypeScript declarations: 12KB
- Total dist: 68KB

### Breaking Changes
None (initial release)

### Fixed
- ✅ **SECURITY FIX**: changePassword now validates current password before allowing change
  - Previous behavior: Any authenticated user could change password without knowing current one
  - New behavior: Current password must be provided and validated
  - Added `findPasswordHash()` method to UserRepository interface
  - Added security tests to prevent regression

### Migration Guide
If upgrading from pre-release versions:

1. **UserRepository interface change**:
```typescript
// Add this method to your UserRepository implementation
async findPasswordHash(id: string): Promise<string | null> {
  const user = await this.db.user.findUnique({
    where: { id },
    select: { passwordHash: true },
  });
  return user?.passwordHash || null;
}
```

2. **changePassword behavior**:
```typescript
// Old (insecure):
await authService.changePassword(userId, '', newPassword);

// New (secure):
await authService.changePassword(userId, currentPassword, newPassword);
// Will throw InvalidCredentialsError if currentPassword is wrong
```

### Notes
- Designed for microservices architecture
- Stateless authentication (JWT)
- Ready for Supabase provider implementation
- Production-ready with proper testing
- Follows platform architecture guidelines
- Compatible with both SQLite and PostgreSQL databases
