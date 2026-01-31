/**
 * @org/database - Database Client Factory
 * 
 * Provides a unified database client that works with both
 * SQLite (development) and PostgreSQL (production via Supabase).
 */

import { PrismaClient, Prisma } from './generated/client';

// Re-export PrismaClient as DatabaseClient type
export type DatabaseClient = PrismaClient;

// Singleton instance
let dbInstance: DatabaseClient | null = null;

export interface DatabaseConfig {
  /** Override the database URL */
  url?: string;
  /** Enable query logging */
  log?: boolean;
}

/**
 * Creates a new database client instance.
 * Uses DATABASE_URL from environment if not provided.
 */
export function createDatabaseClient(config: DatabaseConfig = {}): DatabaseClient {
  const isDev = process.env['NODE_ENV'] === 'development';
  const { log = isDev } = config;
  
  return new PrismaClient({
    log: log ? ['query', 'info', 'warn', 'error'] : ['error'],
    datasources: config.url ? {
      db: { url: config.url }
    } : undefined,
  });
}

/**
 * Gets the singleton database client instance.
 * Creates one if it doesn't exist.
 */
export function getDatabase(): DatabaseClient {
  if (!dbInstance) {
    dbInstance = createDatabaseClient();
  }
  return dbInstance;
}

/**
 * Disconnects the singleton database client.
 * Call this on application shutdown.
 */
export async function disconnectDatabase(): Promise<void> {
  if (dbInstance) {
    await dbInstance.$disconnect();
    dbInstance = null;
  }
}

/**
 * Resets the singleton instance.
 * Useful for testing.
 */
export function resetDatabaseInstance(): void {
  dbInstance = null;
}

// Re-export only what we need (Prisma namespace for utilities)
export { Prisma, PrismaClient };

// Model types - define inline to avoid tsup/dts issues with Prisma types
export type User = {
  id: string;
  email: string;
  passwordHash: string | null;
  emailVerified: boolean;
  lastSignIn: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type UserProfile = {
  id: string;
  userId: string;
  firstName: string | null;
  lastName: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  phone: string | null;
  mobile: string | null;
  title: string | null;
  timezone: string;
  language: string;
  signature: string | null;
  preferences: string | null;
  companyId: string | null;
  jobTitle: string | null;
  department: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type Company = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  website: string | null;
  vat: string | null;
  address: string | null;
  logoUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type UserSession = {
  id: string;
  userId: string;
  token: string;
  userAgent: string | null;
  ipAddress: string | null;
  expiresAt: Date;
  createdAt: Date;
};

export type UserRole = {
  id: string;
  userId: string;
  role: string;
  scope: string | null;
};
