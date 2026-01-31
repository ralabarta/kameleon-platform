/**
 * tRPC API Server
 *
 * Standalone Express server serving tRPC endpoints.
 */

// IMPORTANT: Load environment variables FIRST, before any other imports
// This ensures all modules that read process.env get the correct values
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env'), override: true });

// Now import everything else
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { createExpressMiddleware } from '@trpc/server/adapters/express';
import { appRouter } from './router';
import { createContext } from './trpc';
import { clearTenantContext, prisma, enableTenantBypass, disableTenantBypass } from '@kameleon/db';
import { logger, logError } from './lib/logger';
import { metricsHandler, metricsMiddleware } from './middleware/metrics';
import { startBackupScheduler, stopBackupScheduler } from './lib/scheduler';
import { startEmailWorker, stopEmailWorker } from './lib/email.worker';
import { backupService } from './services/backup.service';
import { permissionRegistryService } from './services/permission-registry.service';

const PORT = process.env.PORT || 4000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:3000';

/**
 * Start the API server
 */
async function startServer() {
  const app = express();

  // CORS configuration
  app.use(
    cors({
      origin: CORS_ORIGIN,
      credentials: true,
    })
  );

  // Cookie parser for session management
  app.use(cookieParser());

  // Rate limiting middleware (global)
  if (process.env.ENABLE_RATE_LIMITING === 'true') {
    const { rateLimitMiddleware, RATE_LIMITS } = await import('./middleware/rate-limit');
    app.use(rateLimitMiddleware(RATE_LIMITS.API));
    logger.info('Global rate limiting enabled');
  }

  // Sync permissions from module manifests on startup (non-blocking in development)
  const syncPermissions = async () => {
    try {
      const syncResult = await permissionRegistryService.syncAllPermissions();
      logger.info(
        {
          created: syncResult.created,
          updated: syncResult.updated,
          total: syncResult.total,
          modules: syncResult.modules,
        },
        '🔐 Permission catalog synced'
      );
    } catch (error) {
      logError(logger, error as Error, 'Failed to sync permission catalog');
    }
  };

  // In development, sync in background; in production, wait for sync
  if (process.env.NODE_ENV === 'production') {
    await syncPermissions();
  } else {
    // Fire and forget - don't block startup in development
    syncPermissions();
  }

  // Health check endpoint
  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  });

  // Prometheus metrics endpoint
  app.get('/metrics', metricsHandler);

  // Request metrics collection
  app.use(metricsMiddleware);

  // Backup file download endpoint
  app.get('/api/backup/download/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const token = req.cookies?.session || req.headers.authorization?.replace('Bearer ', '');
      
      if (!token) {
        res.status(401).json({ error: 'Unauthorized', message: 'No session token provided' });
        return;
      }

      // Verify SuperAdmin status
      enableTenantBypass();
      try {
        const session = await prisma.session.findFirst({
          where: {
            token,
            expiresAt: { gt: new Date() },
          },
          include: { user: { include: { superAdmin: true } } },
        });

        if (!session?.user?.superAdmin) {
          res.status(403).json({ error: 'Forbidden', message: 'SuperAdmin access required' });
          return;
        }

        const fileInfo = await backupService.getBackupFilePath(id);
        if (!fileInfo) {
          res.status(404).json({ error: 'Not Found', message: 'Backup file not available' });
          return;
        }

        res.setHeader('Content-Disposition', `attachment; filename="${fileInfo.filename}"`);
        res.setHeader('Content-Type', 'application/octet-stream');
        res.sendFile(fileInfo.path);
      } finally {
        disableTenantBypass();
      }
    } catch (error) {
      logError(logger, error as Error, 'Backup download error');
      res.status(500).json({ error: 'Internal Server Error', message: 'Failed to download backup' });
    }
  });

  // OAuth callback endpoint (Google)
  // Note: This endpoint handles the redirect from Google and redirects to the frontend
  app.get('/api/auth/callback/google', async (req, res) => {
    try {
      const { code, state, error } = req.query;

      if (error) {
        logger.warn({ error }, 'Google OAuth error');
        res.redirect(`${CORS_ORIGIN}/login?error=${encodeURIComponent(error as string)}`);
        return;
      }

      if (!code || typeof code !== 'string') {
        res.redirect(`${CORS_ORIGIN}/login?error=missing_code`);
        return;
      }

      // Pass code and state to frontend for TRPC processing
      // This is more secure than handling the token exchange in the redirect
      const params = new URLSearchParams({
        code,
        ...(state && typeof state === 'string' && { state }),
      });

      res.redirect(`${CORS_ORIGIN}/auth/callback/google?${params.toString()}`);
    } catch (error) {
      logError(logger, error as Error, 'Google OAuth callback error');
      res.redirect(`${CORS_ORIGIN}/login?error=oauth_error`);
    }
  });

  // tRPC endpoint
  app.use(
    '/trpc',
    createExpressMiddleware({
      router: appRouter,
      createContext,
      onError: ({ error, type, path, input: _input, ctx, req: _req }) => {
        logger.error(
          {
            type,
            path,
            error: {
              name: error.name,
              message: error.message,
              code: error.code,
            },
            requestId: ctx?.requestId,
            tenantId: ctx?.tenant?.tenantId,
          },
          'tRPC Error'
        );

        // Clear tenant context after error
        if (ctx) {
          clearTenantContext();
        }
      },
    })
  );

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({
      error: 'Not Found',
      message: `Route ${req.method} ${req.url} not found`,
    });
  });

  // Error handler
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    logError(logger, err, 'Express error');

    res.status(500).json({
      error: 'Internal Server Error',
      message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong',
    });
  });

  // Start backup scheduler
  if (process.env.ENABLE_BACKUP_SCHEDULER !== 'false') {
    startBackupScheduler();
  }

  // Stripe Webhook Endpoint
  // Must be defined BEFORE body parsers if we were using global body parsers,
  // but here we use specific body parsers or tRPC handles it.
  // We need raw body for Stripe signature verification.
  app.post(
    '/api/webhooks/stripe',
    express.raw({ type: 'application/json' }),
    async (req, res) => {
      const signature = req.headers['stripe-signature'];

      if (!signature) {
        res.status(400).send('Missing Stripe signature');
        return;
      }

      try {
        const { billingService } = await import('./services/billing.service');
        await billingService.handleWebhook(req.body, signature as string);
        res.status(200).send({ received: true });
      } catch (err: any) {
        // Log is already handled in service
        res.status(400).send(`Webhook Error: ${err.message}`);
      }
    }
  );

  // Start email worker
  startEmailWorker();

  // Start server
  app.listen(PORT, () => {
    logger.info(
      {
        port: PORT,
        trpcEndpoint: `http://localhost:${PORT}/trpc`,
        healthCheck: `http://localhost:${PORT}/health`,
        backupDownload: `http://localhost:${PORT}/api/backup/download/:id`,
        corsOrigin: CORS_ORIGIN,
        environment: process.env.NODE_ENV || 'development',
        rateLimiting: process.env.ENABLE_RATE_LIMITING === 'true',
        backupScheduler: process.env.ENABLE_BACKUP_SCHEDULER !== 'false',
      },
      '🚀 Kameleon Platform API Server started'
    );
  });

  // Graceful shutdown
  process.on('SIGTERM', async () => {
    logger.info('SIGTERM received, shutting down gracefully...');
    stopBackupScheduler();
    await stopEmailWorker();
    process.exit(0);
  });

  process.on('SIGINT', async () => {
    logger.info('SIGINT received, shutting down gracefully...');
    stopBackupScheduler();
    await stopEmailWorker();
    process.exit(0);
  });
}

// Start the server
startServer().catch((err) => {
  logError(logger, err, 'Failed to start server');
  process.exit(1);
});
