import type { PaginatedResponse, PaginationMeta } from '@org/types';

// === Test Data Factories ===

/**
 * Creates a paginated response for testing.
 */
export function createPaginatedResponse<T>(
  data: T[],
  options: Partial<PaginationMeta> = {}
): PaginatedResponse<T> {
  const {
    total = data.length,
    page = 1,
    pageSize = 20,
    totalPages = Math.ceil(total / pageSize),
    hasNext = page < totalPages,
    hasPrev = page > 1,
  } = options;

  return {
    data,
    pagination: {
      total,
      page,
      pageSize,
      totalPages,
      hasNext,
      hasPrev,
    },
  };
}

/**
 * Creates an empty paginated response for testing.
 */
export function createEmptyPaginatedResponse<T>(): PaginatedResponse<T> {
  return createPaginatedResponse<T>([]);
}

// === Mock Utilities ===

/**
 * Creates a deferred promise for testing async behavior.
 */
export function createDeferred<T>() {
  let resolve: (value: T) => void;
  let reject: (reason?: unknown) => void;

  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve: resolve!, reject: reject! };
}

/**
 * Waits for a specified amount of time.
 */
export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Generates a random UUID for testing.
 */
export function generateTestId(): string {
  return `test-${Math.random().toString(36).substring(2, 11)}`;
}

// === Test User Factories ===

export interface TestUser {
  id: string;
  email: string;
  name: string;
  roles: string[];
}

export function createTestUser(overrides: Partial<TestUser> = {}): TestUser {
  return {
    id: generateTestId(),
    email: 'test@example.com',
    name: 'Test User',
    roles: ['user'],
    ...overrides,
  };
}

export function createAdminUser(overrides: Partial<TestUser> = {}): TestUser {
  return createTestUser({
    email: 'admin@example.com',
    name: 'Admin User',
    roles: ['admin', 'user'],
    ...overrides,
  });
}

// === Assertion Helpers ===

/**
 * Checks if an object has all specified keys.
 */
export function hasKeys<T extends object>(obj: T, keys: (keyof T)[]): boolean {
  return keys.every((key) => key in obj);
}

/**
 * Type guard for checking if a value is defined.
 */
export function isDefined<T>(value: T | undefined | null): value is T {
  return value !== undefined && value !== null;
}
