# Changelog - @org/database

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.0.1] - 2024-12-09

### Added
- Initial release of database package
- Prisma client factory with singleton pattern
- Support for dual database backends (SQLite/PostgreSQL)
- Database models:
  - `User` - Core authentication model
  - `UserProfile` - Extended user information (Odoo res.partner style)
  - `Company` - Multi-tenant support
  - `UserSession` - Session management
  - `UserRole` - Role-Based Access Control (RBAC)
- Automatic timestamp fields (`createdAt`, `updatedAt`)
- Cascade delete relationships for data consistency
- Configuration support via environment variables
- Query logging in development mode
- TypeScript type exports for all models
- Comprehensive README with usage examples
- Migration guide for PostgreSQL

### Database Schema
- CUID-based IDs for all models
- Unique constraints on critical fields (email, token)
- Proper indexes for performance
- JSON field support (stored as strings in SQLite)
- Composite unique constraints for UserRole

### Developer Experience
- TypeScript strict mode support
- Prisma Studio integration
- Hot-reload in development
- Simple API: `getDatabase()`, `disconnectDatabase()`
- Testing utilities: `resetDatabaseInstance()`

### Documentation
- Complete README with:
  - Installation guide
  - Usage examples
  - Schema reference
  - PostgreSQL migration guide
  - API reference
  - Troubleshooting section

### Notes
- Development environment uses SQLite for simplicity
- Production should use PostgreSQL (via Supabase)
- JSON fields stored as strings in SQLite (native JSON in PostgreSQL)
- Generated client size: ~574KB (includes Prisma runtime)
