# Changelog - @org/auth-types

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres on [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.0.1] - 2024-12-09

### Added
- Initial release of auth types package
- **Entities** (Domain models):
  - `User` - Core authentication entity
  - `UserWithProfile` - User with profile data (most common)
  - `UserProfile` - Extended user information (Odoo res.partner style)
  - `UserPreferences` - User preferences as JSON
  - `Company` - Multi-tenant company entity
  - `CompanyAddress` - Structured address type
  - `UserSession` - Session management entity
  - `AuthClaims` - JWT payload structure
  - `AuthResult` - Authentication operation result

- **DTOs** (Data Transfer Objects):
  - `SignUpDto` - User registration
  - `SignInDto` - User login
  - `ForgotPasswordDto` - Password reset request
  - `ResetPasswordDto` - Password reset with token
  - `ChangePasswordDto` - Change password (authenticated)
  - `VerifyEmailDto` - Email verification
  - `RefreshTokenDto` - Token refresh
  - `CreateProfileDto` - Profile creation
  - `UpdateProfileDto` - Profile updates
  - `UpdateAvatarDto` - Avatar upload
  - `AdminCreateUserDto` - Admin user creation
  - `AdminUpdateUserDto` - Admin user updates

- **Zod Schemas** (Runtime validation):
  - Base schemas: `emailSchema`, `passwordSchema`, `phoneSchema`
  - Auth schemas: `signUpSchema`, `signInSchema`, `forgotPasswordSchema`, `resetPasswordSchema`, `changePasswordSchema`, `verifyEmailSchema`, `refreshTokenSchema`
  - Profile schemas: `updateProfileSchema`, `updateAvatarSchema`
  - Admin schemas: `adminCreateUserSchema`, `adminUpdateUserSchema`
  - Helper schemas: `userRoleSchema`, `titleSchema`, `languageSchema`, `timezoneSchema`, `displayNameSchema`

- **Enums and Constants**:
  - `USER_ROLES` - Available roles (admin, user, guest)
  - `USER_STATUSES` - User account statuses
  - `USER_TITLES` - Salutations (Mr, Mrs, Ms, Dr, Prof)
  - `SUPPORTED_LANGUAGES` - Available languages (en, es, fr, de)
  - `LANGUAGE_LABELS` - UI labels for languages
  - `COMMON_TIMEZONES` - 32 common timezones
  - `AUTH_ERROR_CODES` - 11 authentication error codes
  - `USER_ROLE_LABELS` - UI labels for roles
  - `USER_STATUS_LABELS` - UI labels for statuses

### Schema Validation Features
- **Email**: RFC-compliant validation, max 255 chars
- **Password**: 8-72 chars, requires uppercase, lowercase, and number
- **Phone**: E.164 international format with regex validation
- **Cross-field validation**: Password confirmation matching
- **Optional fields**: Proper handling with Zod's `.optional()`
- **Custom error messages**: User-friendly validation messages
- **Type inference**: Automatic TypeScript types from schemas

### Security Features
- Strong password requirements enforced
- Phone number format validation (E.164)
- Display name character validation (prevents injection)
- URL validation for avatars
- Max length constraints on all text fields

### Developer Experience
- Full TypeScript support with strict mode
- Tree-shakeable exports (CJS + ESM)
- Type inference from Zod schemas
- Comprehensive JSDoc comments
- Example-rich README documentation
- Zero runtime dependencies except Zod

### Documentation
- Complete README with:
  - Installation and quick start
  - API reference for all types
  - Zod schema usage examples
  - Validation patterns
  - Best practices
  - Common patterns
  - Troubleshooting guide

### Package Size
- CommonJS: 7KB
- ES Modules: 7KB
- TypeScript declarations: 13KB
- Total dist: 48KB

### Notes
- Follows Odoo ERP patterns for user profiles
- Designed for multi-tenant architecture
- Extensible preferences system (JSON)
- Ready for internationalization (i18n)
- Compatible with both SQLite and PostgreSQL
