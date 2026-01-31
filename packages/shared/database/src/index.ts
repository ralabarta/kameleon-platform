/**
 * @org/database
 * 
 * Database client with dual SQLite/PostgreSQL support.
 * 
 * @example
 * ```typescript
 * import { getDatabase } from '@org/database';
 * 
 * const db = getDatabase();
 * const users = await db.user.findMany();
 * ```
 */

export {
  createDatabaseClient,
  getDatabase,
  disconnectDatabase,
  resetDatabaseInstance,
  Prisma,
  PrismaClient,
} from './client';

export type {
  DatabaseClient,
  DatabaseConfig,
  User,
  UserProfile,
  Company,
  UserSession,
  UserRole,
} from './client';
