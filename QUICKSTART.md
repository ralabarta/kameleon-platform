# Quick Start Guide

Complete guide to set up and test the Kameleon Platform in development.

## Prerequisites

- **Node.js** 18+
- **pnpm** 8+ (`npm install -g pnpm`)
- **PostgreSQL** running locally or via Docker
- **Redis** running locally or via Docker

## 1. Environment Setup

### Clone and Install

```bash
git clone <repository-url>
cd kameleon-platform
pnpm install
```

### Environment Variables

Copy environment templates:

```bash
# API
cp apps/api/.env.example apps/api/.env

# Web
cp apps/web/.env.example apps/web/.env
```

### Required Variables

**apps/api/.env**

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/kameleon"
DIRECT_URL="postgresql://postgres:postgres@localhost:5432/kameleon"
REDIS_URL="redis://localhost:6379"
TENANT_CREATION_API_KEY="your-32-char-hex-key"
JWT_SECRET="your-jwt-secret"
```

**apps/web/.env**

```env
NEXT_PUBLIC_API_URL="http://localhost:4000"
```

## 2. Database Setup

### Start PostgreSQL (Docker)

```bash
docker run --name kameleon-postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=kameleon \
  -p 5432:5432 \
  -d postgres:15
```

### Start Redis (Docker)

```bash
docker run --name kameleon-redis \
  -p 6379:6379 \
  -d redis:7-alpine
```

### Run Migrations and Seed

```bash
# Generate Prisma client
pnpm --filter @kameleon/db db:generate

# Run migrations
pnpm --filter @kameleon/db db:migrate

# Seed database (creates SuperAdmin and demo tenant)
pnpm --filter @kameleon/db db:seed
```

## 3. Start Development Servers

Open two terminals:

**Terminal 1 - API Server**

```bash
pnpm --filter @kameleon/api dev
# Runs on http://localhost:4000
```

**Terminal 2 - Web App**

```bash
pnpm --filter @kameleon/web dev
# Runs on http://localhost:3000
```

## 4. Test Accounts

After seeding, these accounts are available:

### SuperAdmin (Platform-wide access)

- **Email**: `superadmin@kameleon.local`
- **Password**: `SuperAdmin123!`
- **Access**: `/superadmin` and all tenant dashboards

### Demo Tenant Admin

- **Email**: `admin@demo.com`
- **Password**: `Demo123!`
- **Tenant**: `demo` (access via `demo.localhost:3000` or direct login)

### Demo Tenant User

- **Email**: `user@demo.com`
- **Password**: `Demo123!`
- **Permissions**: Limited based on assigned role

---

## Manual Testing Guide

### 🔐 Test 1: SuperAdmin Login

1. Go to `http://localhost:3000/login`
2. Login with `superadmin@kameleon.local` / `SuperAdmin123!`
3. Click the **Crown icon** (👑) in sidebar → SuperAdmin Panel
4. **Expected**: See SuperAdmin dashboard with platform stats

### 🏢 Test 2: Tenant Management

1. As SuperAdmin, go to `/superadmin/tenants`
2. Click **Create Tenant**
3. Fill form:
   - Name: `Test Org`
   - Slug: `test-org`
   - Admin Email: `admin@test-org.com`
   - Admin Password: `Test123!`
   - Select a subscription plan
4. Click **Create Tenant**
5. **Expected**: New tenant appears in list

### 💳 Test 3: Subscription Plans

1. Go to `/superadmin/plans`
2. Click **Create Plan**
3. Configure:
   - Name: `Enterprise`
   - Key: `enterprise`
   - Price: $99/month
   - Max Users: 100
   - Select modules
4. **Expected**: Plan card appears with details

### 🎨 Test 4: Tenant Branding

1. Login as tenant admin (`admin@demo.com`)
2. Go to `/settings/branding`
3. Upload a logo (drag & drop or click)
4. Change primary/secondary colors
5. Check the live preview
6. Click **Save Changes**
7. **Expected**: Success toast, colors applied

### 👥 Test 5: User Groups

1. Go to `/settings/groups`
2. Click **Create Group**
3. Name: `Developers`, pick a color
4. Click on the created group
5. **Members tab**: Add users using search
6. **Roles tab**: Assign roles to the group
7. **Expected**: Members inherit role permissions

### ⚙️ Test 6: User Preferences

1. Click your name in the header (top-right)
2. Select **Preferences**
3. Change theme (Light/Dark/System)
4. Change language (English/Español)
5. Toggle notification settings
6. Click **Save Preferences**
7. **Expected**: Theme changes instantly, language after reload

### 🌐 Test 7: i18n (Internationalization)

1. In preferences, select **Español**
2. Save and refresh the page
3. **Expected**: UI labels appear in Spanish
4. Navigate to `/settings/general`
5. **Expected**: "Configuración General" heading

### 🌙 Test 8: Theme Persistence

1. Set theme to **Dark**
2. Refresh the page
3. **Expected**: Dark theme persists
4. Logout and login again
5. **Expected**: Theme still applied (stored in preferences)

---

## Feature Checklist

Use this checklist to verify all features are working:

### SuperAdmin Features

- [ ] Login as SuperAdmin
- [ ] View platform dashboard
- [ ] Create tenant
- [ ] Edit tenant
- [ ] Delete tenant
- [ ] Create subscription plan
- [ ] Edit subscription plan
- [ ] Update platform settings

### Tenant Admin Features

- [ ] View tenant dashboard
- [ ] Manage members (invite, roles)
- [ ] Create/edit roles
- [ ] Create/edit user groups
- [ ] Add members to groups
- [ ] Assign roles to groups
- [ ] Update tenant general settings
- [ ] Update tenant branding

### User Features

- [ ] Login to tenant
- [ ] View dashboard
- [ ] Change theme
- [ ] Change language
- [ ] Update notification preferences

### Security Features

- [ ] SuperAdmin-only routes protected
- [ ] Tenant data isolation
- [ ] Role-based permission checks

---

## Troubleshooting

### "Cannot connect to database"

```bash
# Check PostgreSQL is running
docker ps | grep postgres

# Restart if needed
docker start kameleon-postgres
```

### "Redis connection refused"

```bash
# Check Redis is running
docker ps | grep redis

# Restart if needed
docker start kameleon-redis
```

### "SuperAdmin link not visible"

- Ensure logged in as `superadmin@kameleon.local`
- Check the SuperAdmin record exists in database:

```bash
pnpm --filter @kameleon/db prisma studio
# Look in SuperAdmin table
```

### "Translations not loading"

- Check `apps/web/locales/` folder exists
- Verify next-intl configuration in `apps/web/src/i18n.ts`

---

## Development Commands

| Command                                | Description        |
| -------------------------------------- | ------------------ |
| `pnpm dev`                             | Start all apps     |
| `pnpm build`                           | Build all packages |
| `pnpm lint`                            | Run ESLint         |
| `pnpm typecheck`                       | TypeScript check   |
| `pnpm --filter @kameleon/db db:studio` | Open Prisma Studio |
| `pnpm --filter @kameleon/db db:seed`   | Re-seed database   |

---

**Last Updated**: 2025-12-15
