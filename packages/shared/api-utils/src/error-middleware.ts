import type { Request, Response, NextFunction, ErrorRequestHandler } from 'express';

import { DomainError } from './domain-error';
import { logger } from './logger';

export const errorMiddleware: ErrorRequestHandler = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // Use optional chaining since Request.id might not be set if requestIdMiddleware wasn't used
  const requestId = (req as Request & { id?: string }).id ?? 'unknown';

  if (err instanceof DomainError) {
    logger.warn(
      {
        err: {
          code: err.code,
          message: err.message,
          statusCode: err.statusCode,
        },
        requestId,
      },
      'Domain error'
    );

    res.status(err.statusCode).json({
      ...err.toJSON(),
      requestId,
    });
    return;
  }

  // Error no controlado
  logger.error(
    {
      err: {
        name: err.name,
        message: err.message,
        stack: err.stack,
      },
      requestId,
    },
    'Unhandled error'
  );

  const isProduction = process.env['NODE_ENV'] === 'production';

  res.status(500).json({
    error: isProduction ? 'Internal server error' : err.message,
    code: 'INTERNAL_ERROR',
    requestId,
    timestamp: new Date().toISOString(),
    ...(isProduction ? {} : { stack: err.stack }),
  });
};
