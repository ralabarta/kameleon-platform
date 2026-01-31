# Supabase Deployment Guide

Complete guide for deploying Kameleon Platform to staging/production using Supabase.

---

## 📋 Prerequisites

- Supabase project created
- Node.js 20+
- PostgreSQL database (Supabase provides this)
- Domain configured (optional for staging)

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     Supabase Project                         │
├──────────────┬──────────────┬──────────────┬────────────────┤
│   Database   │   Storage    │   Realtime   │   Edge Funcs   │
│  PostgreSQL  │ tenant-files │  (optional)  │   (optional)   │
└──────────────┴──────────────┴──────────────┴────────────────┘
         │              │
         ▼              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Kameleon Platform                         │
├─────────────────┬───────────────────┬───────────────────────┤
│     API App     │     Web App       │      Worker           │
│   (Node.js)     │   (Next.js)       │    (BullMQ)           │
└─────────────────┴───────────────────┴───────────────────────┘
```

---

## 🚀 Step-by-Step Deployment

### Step 1: Supabase Project Setup

1. **Create Project** at [supabase.com](https://supabase.com)
2. **Get credentials** from Settings > API:
   - `SUPABASE_URL`: Project URL
   - `SUPABASE_KEY`: anon key (public)
   - `SUPABASE_SERVICE_KEY`: service_role key (secret)

3. **Get database URL** from Settings > Database:
   - Copy the "Connection string" (URI format)
   - Add `?sslmode=require` to the end

### Step 2: Database Migration

```bash
# Set environment variable
export DATABASE_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT].supabase.co:5432/postgres?sslmode=require"

# Run migrations
npx prisma migrate deploy

# Generate Prisma client
npx prisma generate

# (Optional) Seed initial data
npx prisma db seed
```

### Step 3: Storage Bucket Setup

1. Go to **Storage** in Supabase dashboard
2. Create bucket: `tenant-files`
3. Go to **SQL Editor** and run:

```sql
-- RLS Policy for tenant files
CREATE POLICY "backend_service_role_access"
ON storage.objects
FOR ALL
USING (
  bucket_id = 'tenant-files'
  AND auth.role() = 'service_role'
)
WITH CHECK (
  bucket_id = 'tenant-files'
  AND auth.role() = 'service_role'
);
```

### Step 4: Environment Configuration

Create `.env` file with these values:

```env
# ===========================================
# DATABASE (from Supabase)
# ===========================================
DATABASE_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT].supabase.co:5432/postgres?sslmode=require"

# ===========================================
# SUPABASE
# ===========================================
SUPABASE_URL="https://[PROJECT].supabase.co"
SUPABASE_KEY="eyJ..."  # anon key
SUPABASE_SERVICE_KEY="eyJ..."  # service_role key (optional)

# ===========================================
# REDIS (Upstash, Railway, or self-hosted)
# ===========================================
REDIS_URL="redis://default:[PASSWORD]@[HOST]:6379"

# ===========================================
# JWT & AUTH
# ===========================================
JWT_SECRET="your-32-char-minimum-secret-key-here"
JWT_EXPIRES_IN="24h"

# ===========================================
# APPLICATION URLs
# ===========================================
APP_URL="https://staging.yourapp.com"
API_URL="https://api-staging.yourapp.com"
NODE_ENV="production"

# ===========================================
# EMAIL (Optional for staging)
# ===========================================
EMAIL_PROVIDER="console"  # Use 'resend' or 'ses' for prod
EMAIL_FROM="Kameleon <noreply@yourapp.com>"

# ===========================================
# WORKER
# ===========================================
WORKER_CONCURRENCY=5
```

### Step 5: Build & Deploy

#### Option A: Railway/Render/Fly.io

```bash
# Build all apps
npm run build

# Deploy API
cd apps/api && npm start

# Deploy Worker (separate service)
cd apps/worker && npm start

# Deploy Web (Vercel/Netlify recommended)
cd apps/web && npm start
```

#### Option B: Docker

```dockerfile
# apps/api/Dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3001
CMD ["npm", "start"]
```

```bash
docker build -t kameleon-api ./apps/api
docker run -p 3001:3001 --env-file .env kameleon-api
```

#### Option C: Vercel (Web Only)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
cd apps/web
vercel --env-file ../.env
```

---

## 🔧 Post-Deployment Configuration

### 1. Verify Health Endpoints

```bash
# API Health
curl https://api-staging.yourapp.com/health

# Expected response:
{
  "status": "healthy",
  "timestamp": "...",
  "services": {
    "database": "connected",
    "redis": "connected"
  }
}
```

### 2. Create Initial Admin User

```bash
# Via API or database
npx prisma db seed
```

### 3. Configure DNS (Production)

| Record             | Type  | Value                             |
| ------------------ | ----- | --------------------------------- |
| app.yourdomain.com | CNAME | your-vercel-deployment.vercel.app |
| api.yourdomain.com | CNAME | your-api-deployment.railway.app   |
| \*.yourdomain.com  | CNAME | your-vercel-deployment.vercel.app |

---

## 📊 Monitoring & Logs

### Supabase Dashboard

- **Database**: Metrics, slow queries, connections
- **Storage**: Usage, files, bandwidth
- **Logs**: Auth logs, API logs

### Application Logs

```bash
# Railway
railway logs -f

# Fly.io
fly logs -a kameleon-api

# Docker
docker logs -f kameleon-api
```

---

## 🔄 Database Backups

Supabase provides automatic daily backups (Pro plan+).

### Manual Backup

```bash
# Export database
pg_dump "$DATABASE_URL" > backup.sql

# Restore
psql "$DATABASE_URL" < backup.sql
```

---

## 🚨 Troubleshooting

| Issue                 | Solution                  |
| --------------------- | ------------------------- |
| Connection refused    | Check firewall, SSL mode  |
| Auth errors           | Verify JWT_SECRET matches |
| Storage 403           | Check RLS policies        |
| Slow queries          | Add database indexes      |
| Worker not processing | Check Redis connection    |

### Debug Mode

```bash
DEBUG=* NODE_ENV=production npm start
```

---

## 📋 Staging Deployment Checklist

- [ ] Supabase project created
- [ ] Database URL configured with SSL
- [ ] Migrations applied
- [ ] Storage bucket created
- [ ] RLS policies applied
- [ ] Environment variables set
- [ ] API deployed and healthy
- [ ] Worker deployed and processing
- [ ] Web app deployed
- [ ] DNS configured
- [ ] SSL certificates valid
- [ ] Health endpoints responding
- [ ] Login flow tested
- [ ] File upload tested

---

## 🔗 Useful Links

- [Supabase Dashboard](https://supabase.com/dashboard)
- [Prisma Migrations](https://www.prisma.io/docs/concepts/components/prisma-migrate)
- [Railway Deployment](https://railway.app)
- [Vercel Deployment](https://vercel.com)
