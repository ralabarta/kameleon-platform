# Environment Variables

This document describes all environment variables used by the Kameleon Platform.

## API Server (`apps/api`)

### Required

| Variable       | Description                           | Example                                          |
| -------------- | ------------------------------------- | ------------------------------------------------ |
| `DATABASE_URL` | PostgreSQL connection string          | `postgresql://user:pass@localhost:5432/kameleon` |
| `JWT_SECRET`   | Secret for JWT signing (min 32 chars) | `your-super-secret-jwt-key-at-least-32-chars`    |

### Optional

| Variable             | Default       | Description                                                   |
| -------------------- | ------------- | ------------------------------------------------------------- |
| `NODE_ENV`           | `development` | Environment: `development`, `production`, `test`              |
| `PORT`               | `3001`        | API server port                                               |
| `LOG_LEVEL`          | `info`        | Log level: `trace`, `debug`, `info`, `warn`, `error`, `fatal` |
| `JWT_ACCESS_EXPIRY`  | `15m`         | Access token expiration                                       |
| `JWT_REFRESH_EXPIRY` | `7d`          | Refresh token expiration                                      |
| `COOKIE_DOMAIN`      | -             | Cookie domain for production                                  |
| `COOKIE_SECURE`      | `true`        | Use HTTPS cookies                                             |
| `CORS_ORIGINS`       | -             | Comma-separated allowed origins                               |
| `REDIS_URL`          | -             | Redis connection for queues                                   |

## Web Frontend (`apps/web`)

### Required

| Variable              | Description            | Example                 |
| --------------------- | ---------------------- | ----------------------- |
| `NEXT_PUBLIC_API_URL` | Base URL for API calls | `http://localhost:3001` |

### Optional

| Variable                 | Default | Description                              |
| ------------------------ | ------- | ---------------------------------------- |
| `NEXT_PUBLIC_APP_DOMAIN` | -       | Production domain (e.g., `kameleon.app`) |

## Worker (`apps/worker`)

### Required

| Variable       | Description                  | Example                  |
| -------------- | ---------------------------- | ------------------------ |
| `DATABASE_URL` | PostgreSQL connection string | Same as API              |
| `REDIS_URL`    | Redis connection for BullMQ  | `redis://localhost:6379` |

### Optional

| Variable    | Default | Description          |
| ----------- | ------- | -------------------- |
| `LOG_LEVEL` | `info`  | Log level for worker |

## Example `.env` Files

### Development (`apps/api/.env`)

```bash
NODE_ENV=development
PORT=3001
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/kameleon_dev"
JWT_SECRET="development-secret-key-minimum-32-characters"
LOG_LEVEL=debug
```

### Production (`apps/api/.env`)

```bash
NODE_ENV=production
PORT=3001
DATABASE_URL="${POSTGRES_URL}"
JWT_SECRET="${JWT_SECRET}"
COOKIE_DOMAIN=".kameleon.app"
COOKIE_SECURE=true
CORS_ORIGINS="https://kameleon.app,https://*.kameleon.app"
REDIS_URL="${REDIS_URL}"
LOG_LEVEL=info
```

## Security Notes

- **Never commit `.env` files** to version control
- Use secrets management (e.g., Vault, AWS Secrets Manager) in production
- Rotate `JWT_SECRET` periodically
- Use strong, unique secrets for each environment

---

**Last Updated**: 2025-12-12
