# Deployment Guide - Kameleon Platform Alpha v0.1.0

## Prerequisites

Before deploying to Vercel, ensure you have:

- ✅ Vercel account ([vercel.com](https://vercel.com))
- ✅ PostgreSQL database (recommended: [Supabase](https://supabase.com) or [Neon](https://neon.tech))
- ✅ GitHub repository connected to Vercel
- ⚠️ SMTP server for emails (optional for alpha, but recommended)

---

## Step 1: Database Setup

### Option A: Supabase (Recommended)

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **Settings** → **Database**
3. Copy the **Connection String** (Pooler mode)
4. Format: `postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres`

### Option B: Neon

1. Create a new project at [neon.tech](https://neon.tech)
2. Copy the connection string
3. Format: `postgresql://[USER]:[PASSWORD]@[HOST]/[DATABASE]?sslmode=require`

---

## Step 2: Configure Environment Variables in Vercel

Go to your Vercel project → **Settings** → **Environment Variables** and add:

### Required Variables

```bash
# Database
DATABASE_URL="postgresql://..." # Your database connection string

# Authentication (Better Auth)
BETTER_AUTH_SECRET="your-super-secret-key-here" # Generate with: openssl rand -base64 32
BETTER_AUTH_URL="https://your-app.vercel.app" # Your Vercel deployment URL

# Next.js
NEXT_PUBLIC_API_URL="https://your-app.vercel.app/api/trpc"
NODE_ENV="production"
```

### Optional Variables

```bash
# Email (SMTP) - Optional for alpha
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_USER="your-email@gmail.com"
SMTP_PASSWORD="your-app-password"
SMTP_FROM="noreply@yourapp.com"

# Stripe (if billing module enabled)
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_PUBLISHABLE_KEY="pk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."

# Feature Flags
ENABLE_ANALYTICS="false"
ENABLE_AI_FEATURES="false"
```

---

## Step 3: Deploy to Vercel

### via Vercel Dashboard

1. Go to [vercel.com/new](https://vercel.com/new)
2. Import your GitHub repository
3. Configure build settings:
   - **Framework Preset:** Next.js
   - **Root Directory:** `apps/web`
   - **Build Command:** `pnpm run build`
   - **Output Directory:** `.next`
   - **Install Command:** `pnpm install`
4. Add environment variables (from Step 2)
5. Click **Deploy**

### via Vercel CLI

```bash
# Install Vercel CLI
pnpm add -g vercel

# Login
vercel login

# Deploy
cd apps/web
vercel --prod
```

---

## Step 4: Run Database Migrations

After first deployment, run migrations:

```bash
# Connect to your database
pnpm --filter @kameleon/db prisma migrate deploy

# Alternatively, if using Vercel CLI:
vercel env pull .env.local
cd packages/db
pnpm prisma migrate deploy
```

---

## Step 5: Seed Initial Data (Optional)

To create demo tenant and test data:

```bash
cd packages/db
pnpm prisma db seed
```

**Note:** For production, you may want to skip seeding or customize the seed data.

---

## Step 6: Create SuperAdmin User

### via Prisma Studio

1. Open Prisma Studio: `cd packages/db && npx prisma studio`
2. Go to **User** table
3. Create a new user with:
   - email: `admin@yourapp.com`
   - name: `Super Admin`
   - isSuperAdmin: `true`
   - password: (hash using bcrypt, or set via auth flow)

### via Database Query

```sql
-- Insert SuperAdmin user
INSERT INTO "User" (id, email, name, "emailVerified", "isSuperAdmin", "createdAt", "updatedAt")
VALUES (
  gen_random_uuid(),
  'admin@yourapp.com',
  'Super Admin',
  true,
  true,
  NOW(),
  NOW()
);
```

---

## Step 7: Verify Deployment

Test these critical flows:

### 1. SuperAdmin Access

- [ ] Login as SuperAdmin
- [ ] Create a new tenant
- [ ] Access SuperAdmin panel
- [ ] Create a project in demo tenant

### 2. Tenant Admin Access

- [ ] Login as Tenant Admin
- [ ] View projects
- [ ] Create work items
- [ ] Add project members

### 3. Member Access

- [ ] Login as Member
- [ ] View assigned projects
- [ ] Create work items
- [ ] Log time entries

### 4. Multi-Tenant Isolation

- [ ] Create 2 separate tenants
- [ ] Verify Tenant A cannot see Tenant B data
- [ ] Verify work items are properly isolated

---

## Troubleshooting

### Build Fails

**Error:** `pnpm: command not found`  
**Solution:** Add build command override: `curl -fsSL https://get.pnpm.io/install.sh | sh - && pnpm run build`

**Error:** `DATABASE_URL is not defined`  
**Solution:** Verify environment variables are set in Vercel dashboard

### Database Connection Issues

**Error:** `P1001: Can't reach database server`  
**Solution:**

- Check database is running
- Verify connection string format
- For Supabase: use Pooler connection, not Direct
- For Neon: ensure `?sslmode=require` is appended

### Migrations Fail

**Error:** `Migration already applied`  
**Solution:** This is safe to ignore if migrating an existing database

**Error:** `Table already exists`  
**Solution:** Run `prisma db push` instead of `migrate deploy` for existing databases

---

## Post-Deployment Checklist

- [ ] Verify all environment variables are set
- [ ] Test SuperAdmin login
- [ ] Create at least one tenant
- [ ] Test work item creation
- [ ] Verify email sending (if configured)
- [ ] Check error tracking (Sentry/etc if configured)
- [ ] Set up custom domain (optional)
- [ ] Configure CORS if needed

---

## Monitoring & Maintenance

### Logs

View deployment logs in Vercel Dashboard → **Deployments** → Select deployment → **Logs**

### Database

Monitor database size and connections:

- Supabase: Dashboard → Database → Usage
- Neon: Dashboard → Monitoring

### Performance

Monitor in Vercel Analytics (if enabled):

- Page load times
- API response times
- Error rates

---

## Rollback

If deployment fails or has issues:

```bash
# Via Vercel Dashboard
# Go to Deployments → Select previous working deployment → Promote to Production

# Via CLI
vercel rollback
```

---

## Support

For issues during deployment:

- Check [KNOWN_ISSUES.md](./KNOWN_ISSUES.md)
- Review Vercel build logs
- Check database connection logs
- Verify environment variables

---

## Next Steps

After successful alpha deployment:

1. Share alpha URL with test users
2. Gather feedback
3. Monitor for errors/issues
4. Plan beta features
5. Document user feedback

**Alpha Version:** v0.1.0  
**Deployment Date:** 2026-01-31  
**Status:** ✅ Ready for Alpha Testing
