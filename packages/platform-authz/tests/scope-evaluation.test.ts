/**
 * Scope Evaluation Tests
 */

import { describe, it, expect } from 'vitest';
import {
  canAccessResource,
  canCreate,
  canReadAll,
  canUpdateAny,
  canDeleteAny,
  getScopeFilter,
} from '../src/scope-evaluation';

describe('canAccessResource', () => {
  it('should allow access with all scope', () => {
    const result = canAccessResource('user-123', 'all');
    expect(result).toBe(true);
  });

  it('should allow access with own scope when user owns resource', () => {
    const result = canAccessResource('user-123', 'own', { ownerId: 'user-123' });
    expect(result).toBe(true);
  });

  it('should deny access with own scope when user does not own resource', () => {
    const result = canAccessResource('user-123', 'own', { ownerId: 'user-456' });
    expect(result).toBe(false);
  });

  it('should throw when own scope used without resource info', () => {
    expect(() => {
      canAccessResource('user-123', 'own');
    }).toThrow(/Resource ownership information required/);
  });

  it('should handle team scope (reserved)', () => {
    const result = canAccessResource('user-123', 'team', { ownerId: 'user-123' });
    expect(result).toBe(true);
  });
});

describe('canCreate', () => {
  it('should allow creation for all scopes', () => {
    expect(canCreate('all')).toBe(true);
    expect(canCreate('own')).toBe(true);
    expect(canCreate('team')).toBe(true);
  });
});

describe('canReadAll', () => {
  it('should return true only for all scope', () => {
    expect(canReadAll('all')).toBe(true);
    expect(canReadAll('own')).toBe(false);
    expect(canReadAll('team')).toBe(false);
  });
});

describe('canUpdateAny', () => {
  it('should return true only for all scope', () => {
    expect(canUpdateAny('all')).toBe(true);
    expect(canUpdateAny('own')).toBe(false);
    expect(canUpdateAny('team')).toBe(false);
  });
});

describe('canDeleteAny', () => {
  it('should return true only for all scope', () => {
    expect(canDeleteAny('all')).toBe(true);
    expect(canDeleteAny('own')).toBe(false);
    expect(canDeleteAny('team')).toBe(false);
  });
});

describe('getScopeFilter', () => {
  it('should return undefined for all scope', () => {
    const filter = getScopeFilter('user-123', 'all');
    expect(filter).toBeUndefined();
  });

  it('should return owner filter for own scope', () => {
    const filter = getScopeFilter('user-123', 'own');
    expect(filter).toEqual({ ownerId: 'user-123' });
  });

  it('should support custom owner field name', () => {
    const filter = getScopeFilter('user-123', 'own', 'createdBy');
    expect(filter).toEqual({ createdBy: 'user-123' });
  });

  it('should return owner filter for team scope (reserved)', () => {
    const filter = getScopeFilter('user-123', 'team');
    expect(filter).toEqual({ ownerId: 'user-123' });
  });
});
