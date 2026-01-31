# Research & Technology Decisions: Platform Core

**Date**: 2025-12-12
**Feature**: Platform Core (001-platform-core)
**Purpose**: Document key technology choices and architectural decisions

## Overview

This document captures the research and rationale behind technology selections for Platform Core. Each decision considers constitution principles, team expertise, ecosystem maturity, and long-term maintainability.

---

## Decision 1: Authentication Provider

**Question**: Which authentication solution should we use for pluggable AuthN?

**Options Evaluated**:

1. **Better Auth** - TypeScript-first auth library
2. **Auth.js (NextAuth v5)** - Established auth solution
3. **Supabase Auth** - Managed auth service
4. **Custom implementation** - Build from scratch

**Decision**: **Better Auth**

**Rationale**:

- **TypeScript-first**: Full type safety, better DX
- **Framework agnostic**: Works with standalone Express server (our `apps/api`)
- **Pluggable**: Easy to swap providers without touching domain logic
- **Modern**: Built for App Router, server components
- **Flexible**: Supports email/password, OAuth, magic links
- **Database sessions**: Works with Prisma naturally

**Alternatives Considered**:

- **Auth.js**: Rejected - primarily designed for Next.js, less type-safe, harder to use in standalone API
- **Supabase Auth**: Rejected - couples us to Supabase, harder to migrate, conflicts with "pluggable AuthN" principle
- **Custom**: Rejected - security risk, time-intensive, not core business value

**Implementation Notes**:

- Install: `npm install better-auth`
- Session storage: Postgres via Prisma
- Cookie-based sessions (HttpOnly, Secure, SameSite=Lax)
- Adapter pattern: wrap Better Auth to make swapping easier later

**References**:

- https://www.better-auth.com/
- Constitution Principle II: Pluggable AuthN / Owned AuthZ

---

## Decision 2: Session Storage Strategy

**Question**: Where should we store session data?

**Options Evaluated**:

1. **Database (Postgres)**
2. **Redis**
3. **JWT (stateless)**
4. **Hybrid (Redis + DB)**

**Decision**: **Database (Postgres)** for MVP, Redis optional later

**Rationale**:

- **Survives restarts**: Sessions persist across API deployments
- **Simpler**: One less service to manage in MVP
- **Audit-friendly**: Session events can be logged easily
- **Sufficient performance**: Session lookups indexed by token, fast enough for MVP scale
- **Better Auth native**: Works out-of-box with Prisma

**Alternatives Considered**:

- **Redis**: Future optimization if session lookups become bottleneck (unlikely at <1000 users)
- **JWT**: Rejected - harder to invalidate, larger tokens, stateless doesn't fit audit requirements
- **Hybrid**: Rejected - premature complexity for MVP

**Performance Considerations**:

- Session table indexed on `token` (UUID)
- Expected load: ~100 concurrent users = ~100 session lookups/min
- Postgres can handle this easily (<5ms per lookup)

**Migration Path**:

- If sessions become bottleneck, add Redis cache in front of DB
- Keep DB as source of truth, Redis as cache (TTL-based)

**References**:

- Prisma best practices for session storage
- Constitution: Observability (sessions = audit trail)

---

## Decision 3: tRPC Server Architecture

**Question**: Should tRPC live in Next.js API routes or standalone server?

**Options Evaluated**:

1. **Standalone Express/Fastify server**
2. **Next.js API routes**
3. **Separate Next.js app** (API-only)

**Decision**: **Standalone Express server** in `apps/api`

**Rationale**:

- **Independent scaling**: API and frontend scale separately
- **Clear separation**: Backend != frontend, easier to reason about
- **Worker reuse**: API and worker share business logic more naturally
- **Performance**: No Next.js overhead for API-only requests
- **Constitution**: Principle IV (future REST compatibility easier)

**Alternatives Considered**:

- **Next.js API routes**: Rejected - couples frontend/backend deployment, harder to scale independently
- **Separate Next.js**: Rejected - unnecessary Next.js overhead for API-only app

**Implementation**:

```typescript
// apps/api/src/index.ts
import express from 'express';
import { createExpressMiddleware } from '@trpc/server/adapters/express';
import { appRouter } from './routers';
import { createContext } from './context';

const app = express();

app.use(
  '/trpc',
  createExpressMiddleware({
    router: appRouter,
    createContext,
  })
);

app.listen(3001);
```

**Deployment**:

- `apps/web` → Vercel/Netlify (Next.js)
- `apps/api` → Fly.io/Railway (Docker container)
- `apps/worker` → Same as API or separate

**References**:

- tRPC standalone server docs
- Constitution: Internal API First

---

## Decision 4: Tenant-Aware Database Pattern

**Question**: How to enforce tenant isolation at the database layer?

**Options Evaluated**:

1. **Prisma middleware** (auto-filter/insert)
2. **Repository pattern** (manual tenant checks)
3. **Postgres Row-Level Security (RLS)**
4. **Separate databases per tenant**

**Decision**: **Prisma middleware** for auto-filtering

**Rationale**:

- **Automatic**: Developers can't forget to filter by `tenant_id`
- **Single source of truth**: Tenant context injected once, applied everywhere
- **Type-safe**: Prisma's type safety preserved
- **Testable**: Easy to verify no cross-tenant leaks
- **Constitution**: Principle I enforcement at ORM level

**Implementation**:

```typescript
// packages/db/src/tenant-middleware.ts
import { Prisma } from '@prisma/client';

export function createTenantMiddleware(tenantId: string) {
  return Prisma.middleware<any>(async (params, next) => {
    // Auto-insert tenant_id on create
    if (params.action === 'create' && params.model !== 'User') {
      params.args.data = { ...params.args.data, tenant_id: tenantId };
    }

    // Auto-filter by tenant_id on queries
    if (['findMany', 'findFirst', 'findUnique', 'count'].includes(params.action)) {
      if (params.model !== 'User' && params.model !== 'Tenant') {
        params.args.where = {
          ...params.args.where,
          tenant_id: tenantId,
        };
      }
    }

    return next(params);
  });
}
```

**Alternatives Considered**:

- **Repository pattern**: Rejected - boilerplate, easy to forget checks, less type-safe
- **Postgres RLS**: Rejected - requires connection per tenant (connection pool issues), Supabase RLS conflicts with direct Prisma usage
- **Separate DBs**: Rejected - operational nightmare, expensive

**Testing Strategy**:

- Integration tests with 2 tenants
- Attempt cross-tenant queries, verify empty results
- Verify audit logs never leak across tenants

**References**:

- Prisma middleware docs
- Multi-tenant SaaS patterns

---

## Decision 5: Audit Event Processing

**Question**: Should audit log writes be synchronous or asynchronous?

**Options Evaluated**:

1. **Async via worker** (BullMQ job)
2. **Sync writes** (inline with mutation)
3. **Event streaming** (Kafka/NATS)

**Decision**: **Async via worker** (BullMQ)

**Rationale**:

- **Non-blocking**: Mutations don't wait for audit write (faster API)
- **Reliable**: Job retries ensure audit events aren't lost
- **Scalable**: Worker processes audit independently
- **Batching**: Can batch writes for efficiency (future optimization)
- **Constitution**: Principle VI (observability) with performance

**Implementation**:

```typescript
// After successful mutation
await auditQueue.add('audit-event', {
  tenantId,
  userId,
  action: 'role.updated',
  entityType: 'Role',
  entityId: role.id,
  before: oldRole,
  after: newRole,
  requestId,
});
```

**Alternatives Considered**:

- **Sync writes**: Rejected - adds 10-50ms to every mutation, impacts UX
- **Event streaming**: Rejected - overkill for MVP, operational complexity

**Failure Handling**:

- Job retries: 3 attempts with exponential backoff
- Dead letter queue for manual review
- Alert on sustained audit failures

**Performance Impact**:

- Queue add: ~1-2ms (acceptable overhead)
- Worker processes: ~100 audit events/second capacity
- MVP needs: ~10 events/second peak

**References**:

- BullMQ patterns for audit logging
- GDPR/compliance requirements for audit trails

---

## Decision 6: Monorepo Tool

**Question**: Which monorepo tool should we use?

**Options Evaluated**:

1. **Turborepo**
2. **Nx**
3. **Lerna**
4. **pnpm workspaces** (no tool)

**Decision**: **Turborepo**

**Rationale**:

- **Simple**: Easier learning curve than Nx
- **Fast**: Excellent caching, parallel execution
- **Vercel integration**: Owned by Vercel, works great with Next.js
- **TypeScript-first**: Built for TS monorepos
- **Remote caching**: Built-in (useful for CI/CD)

**Alternatives Considered**:

- **Nx**: Rejected - more powerful but steeper learning curve, overkill for our needs
- **Lerna**: Rejected - older, less maintained, slower
- **pnpm workspaces**: Rejected - no caching, build orchestration manual

**Setup**:

```json
// turbo.json
{
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**"]
    },
    "test": {
      "dependsOn": ["build"]
    },
    "dev": {
      "cache": false
    }
  }
}
```

**References**:

- https://turbo.build/repo
- Monorepo best practices

---

## Decision 7: Frontend UI Component Library

**Question**: Should we use a component library or build from scratch?

**Options Evaluated**:

1. **shadcn/ui** (copy-paste components)
2. **Radix UI** (headless primitives)
3. **Material UI**
4. **Chakra UI**
5. **Custom components**

**Decision**: **shadcn/ui**

**Rationale**:

- **Own the code**: Components copied into repo, full control
- **Accessible**: Built on Radix UI primitives (WCAG AA)
- **Customizable**: TailwindCSS styling, easy to adapt
- **Modern**: React Server Components compatible
- **No bundle bloat**: Only include what you use
- **Active community**: Well-maintained, good docs

**Alternatives Considered**:

- **Radix UI**: Rejected - too low-level, more work to style
- **Material UI**: Rejected - heavy bundle, opinionated design
- **Chakra UI**: Rejected - bundle size, less Next.js 14 support
- **Custom**: Rejected - time-intensive, accessibility hard

**Components Needed**:

- Button, Input, Select, Checkbox, RadioGroup
- Dialog, Sheet, Dropdown Menu
- Table, Tabs
- Toast (notifications)
- Form components (React Hook Form integration)

**References**:

- https://ui.shadcn.com/
- Accessibility best practices

---

## Decision 8: Email Service

**Question**: Which email service for transactional emails (invitations, notifications)?

**Options Evaluated**:

1. **Resend**
2. **SendGrid**
3. **AWS SES**
4. **Postmark**

**Decision**: **Resend**

**Rationale**:

- **Developer-friendly**: Great DX, simple API
- **TypeScript SDK**: First-class TS support
- **React Email**: Built-in templates with React
- **Generous free tier**: 100 emails/day free, 3000 emails/month for $20
- **Deliverability**: Good reputation, DKIM/SPF built-in
- **Modern**: Built for modern stacks

**Alternatives Considered**:

- **SendGrid**: Rejected - complex pricing, older API design
- **AWS SES**: Rejected - requires AWS setup, more config
- **Postmark**: Good alternative, but Resend has better DX

**Implementation**:

```typescript
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

await resend.emails.send({
  from: 'noreply@kameleon.app',
  to: user.email,
  subject: 'Invitation to join ' + tenant.name,
  react: InvitationEmail({ tenant, inviteLink }),
});
```

**Templates**:

- Invitation to tenant
- Password reset (if supporting)
- Welcome email
- Role changed notification

**References**:

- https://resend.com/
- React Email: https://react.email/

---

## Decision 9: Testing Stack

**Question**: What testing tools should we use?

**Options Evaluated**:

1. **Vitest** (unit + integration)
2. **Jest** (unit + integration)
3. **Playwright** (E2E)
4. **Cypress** (E2E)

**Decision**: **Vitest** for unit/integration, **Playwright** for E2E

**Rationale**:

**Vitest**:

- **Fast**: ESM-first, faster than Jest
- **Vite-powered**: Works seamlessly with Vite (if using for tooling)
- **Jest-compatible**: Same API as Jest, easy migration
- **TypeScript**: First-class TS support

**Playwright**:

- **Cross-browser**: Chromium, Firefox, WebKit
- **Reliable**: Auto-waiting, less flaky than Cypress
- **Fast**: Parallel execution
- **Modern**: Better API than Cypress

**Alternatives Considered**:

- **Jest**: Good, but slower than Vitest
- **Cypress**: Rejected - slower, more flaky, only Chromium-based

**Test Structure**:

```
packages/db/tests/           # Database tests
apps/api/tests/
  ├── unit/                  # Pure functions
  ├── integration/           # API endpoints
  └── e2e/                   # Full flows
apps/web/tests/
  ├── unit/                  # Component tests
  └── e2e/                   # Playwright
```

**Coverage Goals**:

- Unit: 80%+ for critical logic (tenancy, authz)
- Integration: All tRPC procedures
- E2E: Critical user flows (login, invite, RBAC)

**References**:

- https://vitest.dev/
- https://playwright.dev/

---

## Decision 10: Type Safety & Validation

**Question**: How to ensure type safety across the stack?

**Options Evaluated**:

1. **Zod** (runtime validation + TS inference)
2. **Yup**
3. **io-ts**
4. **TypeScript only** (compile-time)

**Decision**: **Zod** for runtime validation

**Rationale**:

- **Runtime safety**: Validates data at runtime, not just compile-time
- **Type inference**: TS types auto-generated from schemas
- **tRPC integration**: First-class tRPC support
- **DX**: Best-in-class error messages
- **Composable**: Easy to build complex schemas

**Use Cases**:

- tRPC input validation
- Environment variable validation
- API response validation
- Form validation (React Hook Form)

**Example**:

```typescript
import { z } from 'zod';

export const createRoleInput = z.object({
  name: z.string().min(1).max(50),
  permissions: z.array(z.string()),
});

export type CreateRoleInput = z.infer<typeof createRoleInput>;

// tRPC procedure
.mutation({
  input: createRoleInput,
  async resolve({ input, ctx }) {
    // input is typed as CreateRoleInput
  }
})
```

**Alternatives Considered**:

- **Yup**: Older, less type-safe
- **io-ts**: More complex API, less popular
- **TS only**: Rejected - no runtime validation

**References**:

- https://zod.dev/
- tRPC + Zod integration

---

## Summary of Technology Stack

| Category               | Technology               | Rationale                         |
| ---------------------- | ------------------------ | --------------------------------- |
| **Language**           | TypeScript 5.3+          | Type safety, ecosystem            |
| **Runtime**            | Node.js 20 LTS           | Long-term support, stable         |
| **Monorepo**           | Turborepo                | Simple, fast, Vercel integration  |
| **Frontend Framework** | Next.js 14+ (App Router) | React Server Components, modern   |
| **UI Components**      | shadcn/ui + TailwindCSS  | Accessible, customizable, owned   |
| **API**                | tRPC 10+                 | Type-safe, DX, internal API       |
| **API Server**         | Express (standalone)     | Independent scaling               |
| **Database**           | Postgres 15+ (Supabase)  | Managed, reliable, UUIDs          |
| **ORM**                | Prisma 5+                | Type-safe, migrations, middleware |
| **Authentication**     | Better Auth              | TypeScript-first, pluggable       |
| **Session Storage**    | Database (Postgres)      | Survives restarts, simple         |
| **Queue**              | BullMQ + Redis           | Reliable, retries, observability  |
| **Email**              | Resend                   | Modern, React Email, great DX     |
| **Validation**         | Zod                      | Runtime + compile-time safety     |
| **Testing (Unit/Int)** | Vitest                   | Fast, Jest-compatible             |
| **Testing (E2E)**      | Playwright               | Cross-browser, reliable           |
| **Storage**            | Supabase Storage         | Managed, S3-compatible            |

---

## Open Questions & Future Research

### 1. Caching Strategy

**Status**: Deferred to post-MVP
**Question**: When/where to add Redis caching?
**Options**:

- Session caching (if DB sessions slow)
- Permission caching (if RBAC checks slow)
- Tenant metadata caching

**Decision Criteria**:

- Monitor p95 latency
- If session lookups >10ms regularly, add Redis
- If permission checks >20ms, add cache

### 2. Rate Limiting

**Status**: Deferred to post-MVP
**Question**: Client-based or Redis-based rate limiting?
**Options**:

- Upstash Rate Limit
- Custom Redis + sliding window
- CloudFlare (network level)

**Decision Criteria**:

- MVP: Basic rate limiting in middleware (in-memory)
- Post-MVP: Redis-based for distributed rate limiting

### 3. Search/Filtering

**Status**: Deferred to post-MVP
**Question**: Do we need full-text search?
**Options**:

- Postgres full-text search
- TypeSense
- Elasticsearch

**Decision Criteria**:

- MVP: Postgres LIKE queries sufficient
- If search becomes complex (autocomplete, fuzzy), add TypeSense

### 4. Real-Time Updates

**Status**: Out of MVP scope
**Question**: WebSockets for real-time features?
**Options**:

- tRPC subscriptions (WebSocket)
- Server-Sent Events (SSE)
- Polling

**Decision Criteria**:

- Not needed for MVP
- Future: SSE for notifications, WS for collaborative features

---

## Risk Mitigation

| Risk                       | Mitigation                                                        | Status       |
| -------------------------- | ----------------------------------------------------------------- | ------------ |
| **Cross-tenant data leak** | Prisma middleware enforces isolation; extensive integration tests | ✅ Addressed |
| **Session security**       | HttpOnly cookies, HTTPS only, short expiry                        | ✅ Addressed |
| **Auth provider lock-in**  | Adapter pattern wraps Better Auth                                 | ✅ Addressed |
| **Audit log data loss**    | BullMQ retries + dead letter queue                                | ✅ Addressed |
| **Performance bottleneck** | Monitor metrics, Redis ready for caching                          | 🟡 Monitor   |
| **Email deliverability**   | Resend has good reputation, SPF/DKIM                              | 🟡 Monitor   |

---

## References & Resources

1. **Constitution**: `.specify/memory/constitution.md`
2. **Spec**: `specs/001-platform-core/spec.md`
3. **tRPC Docs**: https://trpc.io/
4. **Prisma Docs**: https://www.prisma.io/
5. **Better Auth**: https://www.better-auth.com/
6. **Next.js 14**: https://nextjs.org/docs
7. **shadcn/ui**: https://ui.shadcn.com/
8. **BullMQ**: https://docs.bullmq.io/
9. **Multi-Tenant SaaS**: https://github.com/vercel/platforms (reference architecture)
10. **Security Best Practices**: OWASP Top 10

---

**Research Status**: ✅ Complete
**Next Step**: Phase 1 - Design & Contracts (data-model.md, contracts/)
