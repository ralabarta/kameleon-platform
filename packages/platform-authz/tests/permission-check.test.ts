/**
 * Permission Check Tests
 */

import { describe, it, expect } from 'vitest';
import {
  hasPermission,
  hasAnyPermission,
  hasAllPermissions,
  requirePermission,
  ForbiddenError,
  AuthContext,
} from '../src/permission-check';

const mockContext: AuthContext = {
  userId: 'user-123',
  tenantId: 'tenant-456',
  permissions: [
    { key: 'platform.user.invite', scope: 'all' },
    { key: 'platform.user.manage', scope: 'all' },
    { key: 'platform.role.create', scope: 'own' },
  ],
};

describe('hasPermission', () => {
  it('should return allowed when user has permission with correct scope', () => {
    const result = hasPermission(mockContext, 'platform.user.invite', 'all');
    expect(result.allowed).toBe(true);
  });

  it('should return not allowed when user lacks permission', () => {
    const result = hasPermission(mockContext, 'platform.nonexistent', 'all');
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain('Missing permission');
  });

  it('should return not allowed when scope is insufficient', () => {
    const result = hasPermission(mockContext, 'platform.role.create', 'all');
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain('requires \'all\' scope');
  });

  it('should allow own scope when own is required', () => {
    const result = hasPermission(mockContext, 'platform.role.create', 'own');
    expect(result.allowed).toBe(true);
  });

  it('should default to all scope when not specified', () => {
    const result = hasPermission(mockContext, 'platform.user.invite');
    expect(result.allowed).toBe(true);
  });
});

describe('hasAnyPermission', () => {
  it('should return true when user has at least one permission', () => {
    const result = hasAnyPermission(mockContext, [
      'platform.user.invite',
      'platform.nonexistent',
    ]);
    expect(result).toBe(true);
  });

  it('should return false when user has none of the permissions', () => {
    const result = hasAnyPermission(mockContext, [
      'platform.nonexistent1',
      'platform.nonexistent2',
    ]);
    expect(result).toBe(false);
  });
});

describe('hasAllPermissions', () => {
  it('should return true when user has all permissions', () => {
    const result = hasAllPermissions(mockContext, [
      'platform.user.invite',
      'platform.user.manage',
    ]);
    expect(result).toBe(true);
  });

  it('should return false when user lacks any permission', () => {
    const result = hasAllPermissions(mockContext, [
      'platform.user.invite',
      'platform.nonexistent',
    ]);
    expect(result).toBe(false);
  });
});

describe('requirePermission', () => {
  it('should not throw when user has permission', () => {
    expect(() => {
      requirePermission(mockContext, 'platform.user.invite', 'all');
    }).not.toThrow();
  });

  it('should throw ForbiddenError when user lacks permission', () => {
    expect(() => {
      requirePermission(mockContext, 'platform.nonexistent', 'all');
    }).toThrow(ForbiddenError);
  });

  it('should throw with descriptive message', () => {
    expect(() => {
      requirePermission(mockContext, 'platform.nonexistent', 'all');
    }).toThrow(/Missing permission/);
  });
});
