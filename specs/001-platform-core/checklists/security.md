# Security Checklist - Multi-Tenant Isolation

Use this checklist to validate security of multi-tenant implementations.

## Data Access Controls

- [x] All database queries include tenant_id filter
- [x] No tenant_id accepted from client input
- [x] Tenant context extracted from session, not request body
- [x] Service methods require tenant context parameter
- [x] No raw SQL queries without tenant filtering

## Authentication

- [x] JWT tokens contain tenant context
- [x] Tokens validated on every request
- [x] Refresh tokens bound to specific tenant
- [x] Session invalidation clears all tokens
- [x] Password hashing uses bcrypt with proper salt rounds

## Authorization

- [x] All mutations require explicit permission check
- [x] System roles cannot be deleted or modified
- [x] Permission cache invalidated on role changes
- [ ] Row-level security for additional protection (optional)

## API Security

- [x] CORS configured for subdomain access only
- [x] HTTPS-only cookies in production
- [x] Rate limiting configured
- [x] Request logging includes tenant context
- [x] Error messages don't leak internal details

## Data Isolation Verification

- [x] Integration tests verify cross-tenant access denied
- [x] Audit log captures tenant-scoped operations
- [x] Database indexes on tenant_id columns
- [x] No global endpoints exposing tenant data

## Sensitive Data

- [x] Passwords never logged
- [x] Tokens never logged
- [x] PII minimized in logs
- [x] Secrets from environment, not code

## Checklist Status

- **Completed**: 2025-12-12
- **Reviewed By**: [Developer Name]
- **Next Review**: [Quarterly]

## Notes

Document any exceptions or compensating controls:

1. _None at this time_
