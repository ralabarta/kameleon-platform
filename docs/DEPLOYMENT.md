# Production Deployment Guide

Complete checklist for deploying Kameleon Platform to production.

## 📋 Pre-Deployment Checklist

### 1. Environment Variables (Required)

```bash
# =========================================
# REQUIRED - These must be set
# =========================================

# Database
DATABASE_URL="postgresql://user:pass@host:5432/kameleon?sslmode=require"

# Redis
REDIS_URL="redis://:password@host:6379"

# JWT
JWT_SECRET="min-32-character-random-string-here"

# Application URLs
APP_URL="https://app.kameleon.io"
API_URL="https://api.kameleon.io"
NODE_ENV="production"
```

### 2. Database Setup

```bash
# Apply migrations
npx prisma migrate deploy

# Generate client
npx prisma generate

# (Optional) Seed data
npx prisma db seed
```

### 3. SSL/TLS Configuration

- [ ] Database URL includes `?sslmode=require`
- [ ] Redis URL uses `rediss://` for TLS or has password
- [ ] API served over HTTPS
- [ ] Valid SSL certificates installed

---

## 🚀 Deployment Steps

### Step 1: Build Applications

```bash
# Install dependencies
npm install --production=false

# Build all packages
npm run build

# Type check
npm run typecheck
```

### Step 2: Database Migration

```bash
# In production environment
DATABASE_URL="..." npx prisma migrate deploy
```

### Step 3: Start Services

```bash
# API Server
cd apps/api && npm start

# Worker
cd apps/worker && npm start

# Web (if self-hosting)
cd apps/web && npm start
```

---

## 🔧 Services Configuration

### PostgreSQL

| Setting           | Value    |
| ----------------- | -------- |
| Min connections   | 5        |
| Max connections   | 20       |
| SSL               | Required |
| Statement timeout | 30s      |

### Redis

| Setting         | Value    |
| --------------- | -------- |
| Connection pool | 10       |
| Max retries     | 3        |
| Keep alive      | 30s      |
| AUTH            | Required |

### Supabase Storage

1. Create bucket: `tenant-files`
2. Apply RLS policies (see `docs/supabase-rls-setup.md`)
3. Configure CORS for your domain

---

## 🛡️ Security Checklist

### Headers (Automatic)

- [x] Content-Security-Policy
- [x] Strict-Transport-Security
- [x] X-Frame-Options: DENY
- [x] X-Content-Type-Options: nosniff
- [x] Referrer-Policy

### Authentication

- [x] JWT token validation
- [x] Session expiry enforcement
- [x] Rate limiting on auth endpoints
- [ ] MFA enabled for admins (optional)

### Data Protection

- [x] Tenant isolation in all queries
- [x] Soft deletes for data retention
- [x] Audit logging enabled
- [x] Input validation with Zod

---

## 📊 Monitoring Setup

### Required Environment Variables

```bash
# Error Tracking (Sentry)
SENTRY_DSN="https://...@sentry.io/..."

# APM (Datadog)
DD_API_KEY="..."
DD_APP_KEY="..."
DD_SITE="datadoghq.com"

# Logging
LOG_LEVEL="info"
```

### Health Check Endpoints

| Endpoint        | Purpose               |
| --------------- | --------------------- |
| `/health`       | Basic health check    |
| `/health/ready` | Readiness probe       |
| `/health/live`  | Liveness probe        |
| `/health/db`    | Database connectivity |
| `/health/redis` | Redis connectivity    |

### Recommended Alerts

| Alert                | Condition | Severity |
| -------------------- | --------- | -------- |
| API 5xx Rate         | > 1%      | Critical |
| Response Time P95    | > 2s      | Warning  |
| Database Connections | > 80%     | Warning  |
| Worker Queue Backlog | > 1000    | Warning  |
| Failed Jobs          | > 10/hour | Warning  |

---

## 🔄 CI/CD Pipeline

### GitHub Actions Example

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Install dependencies
        run: npm ci

      - name: Run tests
        run: npm test

      - name: Build
        run: npm run build

      - name: Deploy API
        run: |
          # Your deployment command
          # e.g., fly deploy, railway deploy, etc.

      - name: Run migrations
        run: npx prisma migrate deploy
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL }}
```

---

## 🔙 Rollback Procedure

### Application Rollback

```bash
# If using container deployments
docker rollback kameleon-api --to-revision=PREVIOUS

# If using Vercel/Fly/Railway
fly releases rollback -a kameleon-api
```

### Database Rollback

```bash
# List migrations
npx prisma migrate status

# Rollback last migration (if needed)
npx prisma migrate reset --skip-seed
npx prisma migrate deploy --to=PREVIOUS_MIGRATION
```

---

## 📝 Post-Deployment Verification

### Smoke Tests

1. [ ] Login flow works
2. [ ] Tenant switching works
3. [ ] API endpoints respond
4. [ ] Worker processes jobs
5. [ ] File uploads work
6. [ ] Audit logs are created

### Performance Baseline

- [ ] Homepage loads < 2s
- [ ] API response < 200ms (p50)
- [ ] No console errors
- [ ] No 5xx errors

---

## 🆘 Troubleshooting

### Common Issues

| Issue                      | Solution                         |
| -------------------------- | -------------------------------- |
| Database connection failed | Check SSL, credentials, firewall |
| Redis connection refused   | Check AUTH, network access       |
| JWT Invalid                | Verify JWT_SECRET matches        |
| CORS errors                | Check API_URL in frontend        |
| File upload fails          | Verify Supabase RLS policies     |

### Debug Mode

```bash
# Enable debug logging
DEBUG=* NODE_ENV=production npm start

# View slow queries
# Set in DATABASE_URL: ?log=query
```

---

## 📞 Support

- **Issues**: GitHub Issues
- **Docs**: `/docs` directory
- **API Reference**: `specs/001-platform-core/contracts/`
