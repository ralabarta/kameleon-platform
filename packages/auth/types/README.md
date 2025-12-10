# @org/auth-types

Type definitions and validation schemas for the authentication module of KameleonLabs Platform.

## Overview

This package provides:
- **TypeScript types** for entities, DTOs, and domain models
- **Zod schemas** for runtime validation
- **Enums and constants** for authentication
- **Type-safe validation** with automatic type inference

## Installation

```bash
pnpm add @org/auth-types
```

## Usage

### Importing Types

```typescript
import type { User, UserWithProfile, SignUpDto, AuthResult } from '@org/auth-types';
```

### Importing Schemas

```typescript
import { signUpSchema, passwordSchema, emailSchema } from '@org/auth-types';
```

### Importing Enums

```typescript
import { USER_ROLES, USER_STATUSES, AUTH_ERROR_CODES } from '@org/auth-types';
```

## Core Types

### User (Authentication)

Core user entity for authentication:

```typescript
interface User {
  id: string;
  email: string;
  emailVerified: boolean;
  lastSignIn: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
```

### UserWithProfile

Most common use case - user with profile data:

```typescript
interface UserWithProfile extends User {
  profile: UserProfile | null;
}
```

### UserProfile (Extended)

Comprehensive user profile inspired by Odoo's res.partner:

```typescript
interface UserProfile {
  id: string;
  userId: string;

  // Personal info
  firstName: string | null;
  lastName: string | null;
  displayName: string | null;
  avatarUrl: string | null;

  // Contact info
  phone: string | null;
  mobile: string | null;

  // Professional
  title: string | null;          // Mr, Mrs, Dr, etc.
  jobTitle: string | null;       // Software Engineer
  department: string | null;     // Engineering
  companyId: string | null;

  // Preferences
  timezone: string;              // Default: UTC
  language: string;              // Default: es
  signature: string | null;      // Email signature

  // Custom preferences (JSON)
  preferences: UserPreferences | null;

  createdAt: Date;
  updatedAt: Date;
}
```

### UserPreferences

User preferences stored as JSON:

```typescript
interface UserPreferences {
  theme?: 'light' | 'dark' | 'system';
  notifications?: {
    email?: boolean;
    push?: boolean;
    sms?: boolean;
  };
  dateFormat?: string;
  numberFormat?: string;
  [key: string]: unknown; // Extensible
}
```

### Company (Multi-tenant)

```typescript
interface Company {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  website: string | null;
  vat: string | null;           // Tax ID
  address: CompanyAddress | null;
  logoUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}
```

### AuthClaims (JWT Payload)

Claims stored in JWT tokens:

```typescript
interface AuthClaims {
  sub: string;              // User ID
  email: string;
  emailVerified: boolean;
  roles: UserRole[];
  iat?: number;             // Issued at
  exp?: number;             // Expiration
}
```

### AuthResult

Result from authentication operations:

```typescript
interface AuthResult {
  user: UserWithProfile;
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;        // Seconds
}
```

## DTOs (Data Transfer Objects)

### SignUpDto

```typescript
interface SignUpDto {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
}
```

### SignInDto

```typescript
interface SignInDto {
  email: string;
  password: string;
  rememberMe?: boolean;
}
```

### UpdateProfileDto

```typescript
interface UpdateProfileDto {
  firstName?: string;
  lastName?: string;
  displayName?: string;
  phone?: string;
  mobile?: string;
  title?: string;
  jobTitle?: string;
  department?: string;
  timezone?: string;
  language?: string;
  signature?: string;
}
```

### Other DTOs

- `ForgotPasswordDto`
- `ResetPasswordDto`
- `ChangePasswordDto`
- `VerifyEmailDto`
- `RefreshTokenDto`
- `UpdateAvatarDto`
- `AdminCreateUserDto`
- `AdminUpdateUserDto`

## Zod Schemas

All DTOs have corresponding Zod schemas for validation.

### Basic Schemas

```typescript
import { emailSchema, passwordSchema, phoneSchema } from '@org/auth-types';

// Email validation
const email = emailSchema.parse('user@example.com');

// Password validation (8+ chars, uppercase, lowercase, number)
const password = passwordSchema.parse('SecurePass123');

// Phone validation (E.164 format)
const phone = phoneSchema.parse('+1234567890'); // Optional
```

### Password Requirements

The `passwordSchema` enforces:
- Minimum 8 characters
- Maximum 72 characters (bcrypt limit)
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- **Note:** Special characters are allowed but not required

### Auth Schemas

```typescript
import { signUpSchema, signInSchema } from '@org/auth-types';

// Sign up validation
const signUpData = signUpSchema.parse({
  email: 'user@example.com',
  password: 'SecurePass123',
  firstName: 'John',
  lastName: 'Doe',
});

// Sign in validation
const signInData = signInSchema.parse({
  email: 'user@example.com',
  password: 'any-password',  // No strength validation on signin
  rememberMe: true,
});
```

### Password Reset Schemas

```typescript
import { resetPasswordSchema, changePasswordSchema } from '@org/auth-types';

// Reset password (with token)
const resetData = resetPasswordSchema.parse({
  token: 'reset-token-123',
  password: 'NewPass123',
  confirmPassword: 'NewPass123',  // Must match
});

// Change password (authenticated)
const changeData = changePasswordSchema.parse({
  currentPassword: 'OldPass123',
  newPassword: 'NewPass456',
  confirmPassword: 'NewPass456',  // Must match
});
```

### Profile Schemas

```typescript
import { updateProfileSchema, updateAvatarSchema } from '@org/auth-types';

// Update profile (all fields optional)
const profileData = updateProfileSchema.parse({
  firstName: 'Jane',
  phone: '+34612345678',  // E.164 format
  timezone: 'Europe/Madrid',
  language: 'es',
});

// Update avatar
const avatarData = updateAvatarSchema.parse({
  avatarUrl: 'https://example.com/avatar.jpg',
});
```

### Type Inference from Schemas

Zod schemas automatically generate TypeScript types:

```typescript
import { z } from 'zod';
import { signUpSchema } from '@org/auth-types';

type SignUpInput = z.infer<typeof signUpSchema>;
// Same as SignUpDto
```

## Enums and Constants

### User Roles

```typescript
import { USER_ROLES, USER_ROLE_LABELS } from '@org/auth-types';

// Available roles
USER_ROLES // ['admin', 'user', 'guest']

// UI labels
USER_ROLE_LABELS // { admin: 'Administrator', user: 'User', guest: 'Guest' }

type UserRole = 'admin' | 'user' | 'guest';
```

### User Statuses

```typescript
import { USER_STATUSES, USER_STATUS_LABELS } from '@org/auth-types';

USER_STATUSES
// ['active', 'inactive', 'pending_verification', 'suspended']

type UserStatus = 'active' | 'inactive' | 'pending_verification' | 'suspended';
```

### Titles

```typescript
import { USER_TITLES } from '@org/auth-types';

USER_TITLES // ['Mr', 'Mrs', 'Ms', 'Dr', 'Prof']
```

### Languages

```typescript
import { SUPPORTED_LANGUAGES, LANGUAGE_LABELS } from '@org/auth-types';

SUPPORTED_LANGUAGES // ['en', 'es', 'fr', 'de']

LANGUAGE_LABELS
// { en: 'English', es: 'Español', fr: 'Français', de: 'Deutsch' }
```

### Timezones

```typescript
import { COMMON_TIMEZONES } from '@org/auth-types';

COMMON_TIMEZONES
// ['UTC', 'America/New_York', 'Europe/London', ...]
```

### Error Codes

```typescript
import { AUTH_ERROR_CODES } from '@org/auth-types';

AUTH_ERROR_CODES
// ['INVALID_CREDENTIALS', 'EMAIL_NOT_VERIFIED', 'TOKEN_EXPIRED', ...]

type AuthErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'EMAIL_NOT_VERIFIED'
  | 'USER_NOT_FOUND'
  | 'EMAIL_ALREADY_EXISTS'
  | 'TOKEN_EXPIRED'
  | 'INVALID_TOKEN'
  | 'PASSWORD_TOO_WEAK'
  | 'PASSWORDS_DONT_MATCH'
  | 'INCORRECT_PASSWORD'
  | 'SESSION_EXPIRED'
  | 'USER_SUSPENDED';
```

## Validation Examples

### Express Middleware Integration

```typescript
import { signUpSchema } from '@org/auth-types';
import { validate } from '@org/api-utils';

router.post('/register',
  validate({ body: signUpSchema }),
  async (req, res) => {
    // req.body is validated and typed as SignUpDto
    const { email, password } = req.body;
    // ...
  }
);
```

### Manual Validation

```typescript
import { signUpSchema } from '@org/auth-types';
import { ZodError } from 'zod';

try {
  const data = signUpSchema.parse({
    email: 'invalid-email',
    password: 'weak',
  });
} catch (error) {
  if (error instanceof ZodError) {
    console.log(error.errors);
    // [
    //   { path: ['email'], message: 'Invalid email address' },
    //   { path: ['password'], message: 'Password must be at least 8 characters' }
    // ]
  }
}
```

### Safe Parse (No Throw)

```typescript
import { passwordSchema } from '@org/auth-types';

const result = passwordSchema.safeParse('weak');

if (!result.success) {
  console.log(result.error.errors);
} else {
  console.log(result.data); // Validated password
}
```

## Development

### Build

```bash
pnpm build
```

Generates:
- `dist/index.js` (CommonJS)
- `dist/index.mjs` (ES Modules)
- `dist/index.d.ts` (TypeScript declarations)

### Typecheck

```bash
pnpm typecheck
```

### Watch Mode

```bash
pnpm dev
```

## Best Practices

### 1. Always Validate Input

```typescript
// ❌ Bad
function register(data: any) {
  // No validation
}

// ✅ Good
function register(data: unknown) {
  const validated = signUpSchema.parse(data);
  // Now validated and typed
}
```

### 2. Use Type Inference

```typescript
// ❌ Bad - duplicate definitions
interface MySignUpDto {
  email: string;
  password: string;
}

// ✅ Good - single source of truth
import type { SignUpDto } from '@org/auth-types';
```

### 3. Leverage Error Messages

```typescript
try {
  emailSchema.parse('invalid');
} catch (error) {
  if (error instanceof ZodError) {
    // User-friendly messages
    error.errors.forEach(err => {
      console.log(err.message); // "Invalid email address"
    });
  }
}
```

### 4. Extend Schemas When Needed

```typescript
import { updateProfileSchema } from '@org/auth-types';

// Add custom fields
const extendedSchema = updateProfileSchema.extend({
  customField: z.string().optional(),
});
```

## Common Patterns

### Partial Updates

```typescript
// All fields optional - perfect for PATCH endpoints
const profileData = updateProfileSchema.parse({
  firstName: 'Jane', // Only update firstName
});
```

### Password Confirmation

```typescript
// Schemas with .refine() for cross-field validation
resetPasswordSchema.refine(
  (data) => data.password === data.confirmPassword,
  { message: 'Passwords do not match' }
);
```

### Conditional Validation

```typescript
// Different validation for signup vs signin
signUpSchema;   // Strict password validation
signInSchema;   // Any password accepted (already hashed in DB)
```

## API Reference

### Exported Types

- **Entities:** `User`, `UserWithProfile`, `UserProfile`, `Company`, `UserSession`, `AuthClaims`, `AuthResult`
- **DTOs:** 12 DTO interfaces
- **Enums:** `UserRole`, `UserStatus`, `AuthErrorCode`

### Exported Schemas

- **Base:** `emailSchema`, `passwordSchema`, `phoneSchema`, `userRoleSchema`, `titleSchema`, `languageSchema`
- **Auth:** `signUpSchema`, `signInSchema`, `forgotPasswordSchema`, `resetPasswordSchema`, `changePasswordSchema`, `verifyEmailSchema`, `refreshTokenSchema`
- **Profile:** `updateProfileSchema`, `updateAvatarSchema`
- **Admin:** `adminCreateUserSchema`, `adminUpdateUserSchema`

### Exported Constants

- **Roles:** `USER_ROLES`, `USER_ROLE_LABELS`
- **Statuses:** `USER_STATUSES`, `USER_STATUS_LABELS`
- **Languages:** `SUPPORTED_LANGUAGES`, `LANGUAGE_LABELS`
- **Timezones:** `COMMON_TIMEZONES`
- **Titles:** `USER_TITLES`
- **Errors:** `AUTH_ERROR_CODES`

## Troubleshooting

### Zod Validation Errors

If validation fails unexpectedly, check:
1. Email format (must be valid email)
2. Password requirements (8+ chars, uppercase, lowercase, number)
3. Phone format (E.164: `+1234567890`)

### Type Errors

If TypeScript complains about types:

```bash
# Rebuild the package
pnpm build

# Check for type errors
pnpm typecheck
```

### Circular Dependencies

This package has NO dependencies on other @org packages except `@org/types` (base types). It's safe to import from anywhere.

## License

Proprietary - KameleonLabs Platform

## Support

For issues or questions, contact the platform team or check the main repository documentation.
