# Tenant Creation Process

## Overview

Tenant creation in Kameleon Platform is **protected by API key authentication** to prevent unauthorized tenant creation and abuse.

## Security Model

### Why API Key Protection?

1. **Prevents Spam**: Stops malicious users from creating unlimited tenants
2. **Controls Costs**: Each tenant consumes database and infrastructure resources
3. **Ensures Quality**: Only authorized signups are permitted
4. **Audit Trail**: All tenant creations are logged and traceable

### Production vs Development

| Environment     | Security Level                    | Purpose                             |
| --------------- | --------------------------------- | ----------------------------------- |
| **Production**  | Strong random API key (32+ chars) | Strict control over tenant creation |
| **Development** | Simple dev key                    | Easy local development              |
| **Testing**     | Test-specific key                 | Automated testing                   |

---

## Setup Instructions

### 1. Generate API Key

#### For Production (REQUIRED)

Generate a cryptographically secure random key:

```bash
# Unix/Linux/macOS
openssl rand -hex 32

# Windows PowerShell
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 64 | % {[char]$_})

# Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Example output:

```
a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a7b8c9d0e1f2
```

#### For Development

Use the default key from `.env.example`:

```
TENANT_CREATION_API_KEY="dev-only-change-in-production-use-strong-random-key"
```

### 2. Configure Environment Variable

Add to `apps/api/.env`:

```bash
TENANT_CREATION_API_KEY="your-generated-key-here"
```

**IMPORTANT**:

- Never commit this key to git
- Use different keys for each environment
- Rotate keys periodically (recommended: every 90 days)

### 3. Verify Configuration

Start the API server and check logs:

```bash
cd apps/api
pnpm dev
```

You should see:

```
INFO: Tenant creation API key configured ✓
```

---

## How to Create a Tenant

### Method 1: API Call (Programmatic)

```typescript
// Using tRPC client
const result = await trpc.tenant.create.mutate({
  apiKey: process.env.TENANT_CREATION_API_KEY,
  slug: 'acme-corp',
  name: 'Acme Corporation',
  adminEmail: 'admin@acme.com',
  adminName: 'John Doe',
  adminPassword: 'SecurePassword123!',
});

console.log(`Tenant created: ${result.tenant.slug}`);
console.log(`Access at: http://${result.tenant.slug}.localhost:3000`);
```

### Method 2: HTTP Request (cURL)

```bash
curl -X POST http://localhost:4000/trpc/tenant.create \
  -H "Content-Type: application/json" \
  -d '{
    "apiKey": "your-api-key-here",
    "slug": "acme-corp",
    "name": "Acme Corporation",
    "adminEmail": "admin@acme.com",
    "adminName": "John Doe",
    "adminPassword": "SecurePassword123!"
  }'
```

### Method 3: Admin UI (Future)

In a future release, an admin dashboard will allow authorized users to create tenants via UI.

---

## Request Parameters

| Field           | Type   | Required | Validation                         | Description                              |
| --------------- | ------ | -------- | ---------------------------------- | ---------------------------------------- |
| `apiKey`        | string | ✓        | min 1 char                         | API key for authorization                |
| `slug`          | string | ✓        | 2-63 chars, alphanumeric + hyphens | Tenant subdomain identifier              |
| `name`          | string | ✓        | 1-255 chars                        | Tenant display name                      |
| `adminEmail`    | string | ✓        | Valid email format                 | Admin user email                         |
| `adminName`     | string | ✓        | 1-255 chars                        | Admin user full name                     |
| `adminPassword` | string | ✓        | min 8 chars                        | Admin user password (hashed with bcrypt) |

### Slug Rules

- Must be 2-63 characters
- Start and end with alphanumeric character
- Can contain hyphens in the middle
- All lowercase
- Must be globally unique
- Examples:
  - ✅ `acme-corp`, `startup-xyz`, `company123`
  - ❌ `-invalid`, `UPPERCASE`, `invalid_underscore`, `a`

---

## Response

### Success (200 OK)

```json
{
  "tenant": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "slug": "acme-corp",
    "name": "Acme Corporation"
  },
  "message": "Tenant created successfully. Access at: http://acme-corp.localhost:3000"
}
```

### Error Responses

#### Invalid API Key (401 UNAUTHORIZED)

```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Invalid API key. Tenant creation is restricted."
  }
}
```

#### Missing API Key Configuration (500 INTERNAL_SERVER_ERROR)

```json
{
  "error": {
    "code": "INTERNAL_SERVER_ERROR",
    "message": "Tenant creation is not configured. Please contact support."
  }
}
```

#### Slug Already Taken (409 CONFLICT)

```json
{
  "error": {
    "code": "CONFLICT",
    "message": "Tenant slug 'acme-corp' is already taken."
  }
}
```

#### Email Already Registered (409 CONFLICT)

```json
{
  "error": {
    "code": "CONFLICT",
    "message": "Email 'admin@acme.com' is already registered."
  }
}
```

---

## What Gets Created

When a tenant is created, the following are automatically provisioned:

### 1. Tenant Record

- Unique ID
- Slug (subdomain)
- Name

### 2. Admin User

- Email (unique globally)
- Name
- Password (securely hashed with bcrypt)
- Linked to tenant via membership

### 3. Admin Role

- Name: "Admin"
- System role (cannot be deleted)
- All platform permissions assigned

### 4. Membership

- Links admin user to tenant
- Assigns admin role
- Status: "active"

### 5. Subscription

- Default plan: "professional"
- Status: "trial"
- Limits: 50 users, 100 projects
- Modules: platform, projects

### 6. Platform Module

- Core platform module enabled

---

## Security Considerations

### 1. API Key Management

**DO**:

- ✅ Use environment variables (never hardcode)
- ✅ Generate strong random keys (32+ characters)
- ✅ Use different keys per environment
- ✅ Rotate keys periodically
- ✅ Log failed attempts
- ✅ Monitor unusual patterns

**DON'T**:

- ❌ Commit keys to version control
- ❌ Share keys via insecure channels (email, Slack)
- ❌ Use simple/guessable keys
- ❌ Reuse keys across environments
- ❌ Expose keys in client-side code

### 2. Rate Limiting

Future enhancement: Implement rate limiting on tenant creation endpoint:

- Max 5 attempts per IP per hour
- Max 10 tenants per day globally
- Exponential backoff on failed API key attempts

### 3. Monitoring

Production monitoring should track:

- Total tenant creations per day
- Failed API key attempts (potential attacks)
- Tenant creation latency
- Resource usage per tenant

### 4. Audit Trail

All tenant creations are logged with:

- Timestamp
- IP address
- Admin email
- Tenant slug
- Request ID (for tracing)

---

## Troubleshooting

### Issue: "Tenant creation is not configured"

**Cause**: `TENANT_CREATION_API_KEY` environment variable is not set.

**Solution**:

1. Check `apps/api/.env` exists
2. Verify `TENANT_CREATION_API_KEY` is defined
3. Restart API server
4. Check server logs for confirmation

### Issue: "Invalid API key"

**Cause**: Provided API key doesn't match configured key.

**Solution**:

1. Verify you're using the correct API key
2. Check for typos or extra spaces
3. Ensure you're targeting the correct environment
4. Verify environment variable is loaded (`echo $TENANT_CREATION_API_KEY`)

### Issue: "Tenant slug is already taken"

**Cause**: Another tenant is using the requested slug.

**Solution**:

1. Choose a different slug
2. Check existing tenants in database: `SELECT slug FROM tenants;`
3. If slug should be available, contact support

---

## Migration from Unprotected Version

If upgrading from a version without API key protection:

### 1. Add Environment Variable

```bash
# Generate new key
openssl rand -hex 32 > .tenant-api-key

# Add to .env
echo "TENANT_CREATION_API_KEY=$(cat .tenant-api-key)" >> apps/api/.env
```

### 2. Update Client Code

Add `apiKey` parameter to all tenant creation calls:

```diff
  await trpc.tenant.create.mutate({
+   apiKey: process.env.TENANT_CREATION_API_KEY,
    slug: 'new-tenant',
    // ... other fields
  });
```

### 3. Test

```bash
# Verify rejection without API key
curl -X POST http://localhost:4000/trpc/tenant.create \
  -H "Content-Type: application/json" \
  -d '{"slug": "test"}'  # Should fail

# Verify acceptance with API key
curl -X POST http://localhost:4000/trpc/tenant.create \
  -H "Content-Type: application/json" \
  -d '{"apiKey": "your-key", "slug": "test", ...}'  # Should succeed
```

---

## Future Enhancements

### Planned Features

1. **Self-Service Signup Flow**
   - Public signup page with email verification
   - Captcha integration (Google reCAPTCHA)
   - Approve/reject pending signups (admin dashboard)

2. **OAuth Integration**
   - Sign up with Google/GitHub/Microsoft
   - Automatic tenant provisioning

3. **Tiered Access**
   - Different API keys for different plans
   - Auto-assign plan based on API key

4. **Webhooks**
   - Notify external systems on tenant creation
   - Integration with CRM/billing systems

---

## FAQ

### Q: How do I rotate the API key?

1. Generate new key
2. Update environment variable
3. Update all clients with new key
4. Old key stops working immediately

### Q: Can I have multiple API keys?

Currently, only one API key is supported. Future versions may support multiple keys for different purposes (e.g., different sales channels).

### Q: Is the API key encrypted in transit?

Yes, if using HTTPS. Always use HTTPS in production.

### Q: What happens if someone guesses my API key?

They can create tenants. This is why:

1. Keys must be strong (32+ random characters)
2. Failed attempts should be monitored
3. Rate limiting should be implemented

### Q: Can users create their own tenants?

Not currently. All tenant creation requires the API key. Future self-service signup will be optional.

---

## Support

For issues or questions:

- **Security concerns**: security@kameleon.app
- **Technical support**: support@kameleon.app
- **Documentation**: docs.kameleon.app

---

**Last Updated**: 2025-12-14
**Version**: 1.0.0
