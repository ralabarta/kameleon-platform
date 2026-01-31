/**
 * @org/auth-api
 * 
 * Backend API for authentication module.
 * 
 * @example
 * ```typescript
 * import { createAuthRouter, AuthService, LocalAuthProvider } from '@org/auth-api';
 * import { authenticate, authorize } from '@org/auth-api';
 * 
 * // Create router with dependencies
 * const authRouter = createAuthRouter({
 *   repository: new PrismaUserRepository(prisma),
 * });
 * 
 * app.use('/auth', authRouter);
 * 
 * // Protect routes
 * app.get('/protected', authenticate(authProvider), (req, res) => {
 *   res.json({ user: req.user });
 * });
 * ```
 */

// Router
export { createAuthRouter } from './routes';
export type { AuthRouterConfig } from './routes';

// Service
export { AuthService } from './services';
export type { AuthServiceConfig } from './services';

// Providers
export { LocalAuthProvider } from './providers';

// Middleware
export { createAuthenticateMiddleware, authenticate, authorize, requireEmailVerified } from './middleware';
export type { AuthenticateOptions } from './middleware';

// Ports (interfaces)
export type {
  AuthProvider,
  AuthProviderConfig,
  AuthProviderFactory,
  AuthProviderResult,
  VerifyTokenOptions,
  UserRepository,
  SessionRepository,
  CreateUserData,
} from './ports';

// Errors
export {
  UserNotFoundError,
  InvalidCredentialsError,
  EmailNotVerifiedError,
  UserSuspendedError,
  EmailAlreadyExistsError,
  InvalidTokenError,
  TokenExpiredError,
  PasswordTooWeakError,
  PasswordsDontMatchError,
  IncorrectPasswordError,
  SessionExpiredError,
} from './errors';
