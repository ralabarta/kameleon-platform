/**
 * Tenant Resolver Tests
 */

import { describe, it, expect } from 'vitest';
import {
  extractTenantFromSubdomain,
  extractTenantFromHeader,
  resolveTenantContext,
  isValidTenantSlug,
} from '../src/resolver';

describe('extractTenantFromSubdomain', () => {
  it('should extract tenant from subdomain', () => {
    expect(extractTenantFromSubdomain('demo.kameleon.app')).toBe('demo');
    expect(extractTenantFromSubdomain('acme-corp.kameleon.app')).toBe('acme-corp');
    expect(extractTenantFromSubdomain('test123.localhost')).toBe('test123');
  });

  it('should handle ports correctly', () => {
    expect(extractTenantFromSubdomain('demo.localhost:3000')).toBe('demo');
    expect(extractTenantFromSubdomain('acme-corp.kameleon.app:8080')).toBe('acme-corp');
  });

  it('should return null for invalid hosts', () => {
    expect(extractTenantFromSubdomain(null)).toBe(null);
    expect(extractTenantFromSubdomain(undefined)).toBe(null);
    expect(extractTenantFromSubdomain('')).toBe(null);
    expect(extractTenantFromSubdomain('localhost')).toBe(null);
    expect(extractTenantFromSubdomain('kameleon.app')).toBe(null);
  });

  it('should ignore reserved subdomains', () => {
    expect(extractTenantFromSubdomain('www.kameleon.app')).toBe(null);
    expect(extractTenantFromSubdomain('api.kameleon.app')).toBe(null);
    expect(extractTenantFromSubdomain('admin.kameleon.app')).toBe(null);
  });

  it('should validate slug format', () => {
    expect(extractTenantFromSubdomain('UPPERCASE.kameleon.app')).toBe(null); // Must be lowercase
    expect(extractTenantFromSubdomain('invalid_slug.kameleon.app')).toBe(null); // No underscores
    expect(extractTenantFromSubdomain('-invalid.kameleon.app')).toBe(null); // Can't start with hyphen
    expect(extractTenantFromSubdomain('invalid-.kameleon.app')).toBe(null); // Can't end with hyphen
  });
});

describe('extractTenantFromHeader', () => {
  it('should extract tenant from header (object)', () => {
    const headers = { 'x-tenant-slug': 'demo' };
    expect(extractTenantFromHeader(headers)).toBe('demo');
  });

  it('should extract tenant from header (case insensitive)', () => {
    const headers = { 'X-Tenant-Slug': 'demo' };
    expect(extractTenantFromHeader(headers)).toBe('demo');
  });

  it('should handle array header values', () => {
    const headers = { 'x-tenant-slug': ['demo', 'other'] };
    expect(extractTenantFromHeader(headers)).toBe('demo');
  });

  it('should handle Map headers', () => {
    const headers = new Map([['x-tenant-slug', 'demo']]);
    expect(extractTenantFromHeader(headers)).toBe('demo');
  });

  it('should handle Headers object', () => {
    const headers = new Headers();
    headers.set('x-tenant-slug', 'demo');
    expect(extractTenantFromHeader(headers)).toBe('demo');
  });

  it('should return null for missing header', () => {
    expect(extractTenantFromHeader({})).toBe(null);
    expect(extractTenantFromHeader(new Map())).toBe(null);
    expect(extractTenantFromHeader(new Headers())).toBe(null);
  });

  it('should validate slug format from header', () => {
    expect(extractTenantFromHeader({ 'x-tenant-slug': 'UPPERCASE' })).toBe(null);
    expect(extractTenantFromHeader({ 'x-tenant-slug': 'invalid_slug' })).toBe(null);
    expect(extractTenantFromHeader({ 'x-tenant-slug': '-invalid' })).toBe(null);
  });
});

describe('resolveTenantContext', () => {
  it('should prioritize subdomain over header', () => {
    const headers = { 'x-tenant-slug': 'header-tenant' };
    const result = resolveTenantContext('subdomain-tenant.kameleon.app', headers);
    expect(result?.tenantSlug).toBe('subdomain-tenant');
  });

  it('should fallback to header when subdomain not available', () => {
    const headers = { 'x-tenant-slug': 'header-tenant' };
    const result = resolveTenantContext('localhost', headers);
    expect(result?.tenantSlug).toBe('header-tenant');
  });

  it('should return null when neither subdomain nor header available', () => {
    const result = resolveTenantContext('localhost', {});
    expect(result).toBe(null);
  });

  it('should return PartialTenantContext when resolved', () => {
    const headers = { 'x-tenant-slug': 'demo' };
    const result = resolveTenantContext('localhost', headers);
    expect(result).toEqual({ tenantSlug: 'demo' });
  });
});

describe('isValidTenantSlug', () => {
  it('should accept valid slugs', () => {
    expect(isValidTenantSlug('demo')).toBe(true);
    expect(isValidTenantSlug('acme-corp')).toBe(true);
    expect(isValidTenantSlug('test123')).toBe(true);
    expect(isValidTenantSlug('a1-b2-c3')).toBe(true);
  });

  it('should reject slugs that are too short', () => {
    expect(isValidTenantSlug('a')).toBe(false);
    expect(isValidTenantSlug('')).toBe(false);
  });

  it('should reject slugs that are too long', () => {
    const longSlug = 'a'.repeat(64);
    expect(isValidTenantSlug(longSlug)).toBe(false);
  });

  it('should reject invalid formats', () => {
    expect(isValidTenantSlug('UPPERCASE')).toBe(false);
    expect(isValidTenantSlug('invalid_slug')).toBe(false);
    expect(isValidTenantSlug('invalid slug')).toBe(false);
    expect(isValidTenantSlug('-invalid')).toBe(false);
    expect(isValidTenantSlug('invalid-')).toBe(false);
    expect(isValidTenantSlug('in--valid')).toBe(true); // Double hyphen is ok
  });

  it('should reject reserved slugs', () => {
    expect(isValidTenantSlug('www')).toBe(false);
    expect(isValidTenantSlug('api')).toBe(false);
    expect(isValidTenantSlug('admin')).toBe(false);
    expect(isValidTenantSlug('login')).toBe(false);
    expect(isValidTenantSlug('static')).toBe(false);
  });
});
