# @org/auth-client Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.0.1] - 2025-01-09

### Added
- Initial release of @org/auth-client
- **React Query Integration**
  - Built on @tanstack/react-query for efficient data management
  - Automatic caching and background refetching
  - Optimistic updates support
- **Core Authentication Hooks**
  - `useAuth()`: Main authentication hook with sign in, sign up, sign out
  - `useUser()`: User profile management hook
  - `useSession()`: Token and session management hook
- **Custom Hook Factories**
  - `useSignIn(options)`: Customizable sign in hook
  - `useSignUp(options)`: Customizable sign up hook
  - `useUpdateProfile(options)`: Customizable profile update hook
- **Utility Hooks**
  - `useHasRole(role)`: Check user roles
  - `useIsVerified()`: Check email verification status
- **AuthProvider Component**
  - Context provider for authentication state
  - Configurable API client
  - Auto-fetch user on mount
  - Custom token storage support
- **Type-Safe API Client**
  - `AuthApiClient` class with all auth endpoints
  - Full TypeScript support
  - Request/response interceptors
  - Singleton pattern with `getAuthApiClient()`
- **Token Management**
  - Automatic token storage (localStorage by default)
  - Token refresh handling
  - Customizable TokenStorage interface
  - SSR-compatible (no window dependency)
- **Authentication Operations**
  - Sign in with email/password
  - Sign up with optional profile data
  - Sign out with cleanup
  - Forgot password flow
  - Reset password with token
  - Change password for authenticated users
  - Refresh access token
  - Get current user with profile
  - Update user profile
  - Update user avatar
- **Developer Experience**
  - Full TypeScript support with exported types
  - Comprehensive JSDoc documentation
  - Query key factory for React Query
  - Error handling with typed responses

### Technical Details
- Built with TypeScript 5.3.3
- React 18.2.0 peer dependency
- @tanstack/react-query 5.17.0
- Bundled with tsup for CJS and ESM outputs
- Zero runtime dependencies (excluding peer deps)

### Dependencies
```json
{
  "@org/auth-types": "workspace:*",
  "@org/api-client": "workspace:*",
  "@tanstack/react-query": "^5.17.0"
}
```

### Breaking Changes
None - initial release

### Migration Guide
First time installation - no migration needed.

## Future Roadmap

### v0.1.0 (Planned)
- OAuth providers support (Google, GitHub, etc.)
- Social login hooks
- Multi-factor authentication hooks
- Session management improvements
- WebSocket integration for real-time auth events
- Biometric authentication support (WebAuthn)
- Enhanced error handling with retry logic
- Offline mode support

### v0.2.0 (Planned)
- Organization/team management hooks
- Permission-based hooks
- Advanced role management
- User impersonation support
- Audit log integration
- Enhanced security features

## Notes

- This is an internal package for the Kameleon Platform
- Follows hexagonal architecture principles
- Integrates with @org/auth-api backend
- Part of Phase 2 implementation (Client & UI)
