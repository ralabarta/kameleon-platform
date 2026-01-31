import { randomUUID } from 'node:crypto';

import type { Request, Response, NextFunction } from 'express';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      id: string;
    }
  }
}

const REQUEST_ID_HEADER = 'x-request-id';

/**
 * Middleware que añade un ID único a cada request.
 * Si el cliente envía x-request-id, lo usa; si no, genera uno nuevo.
 */
export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const existingId = req.headers[REQUEST_ID_HEADER];
  req.id = (typeof existingId === 'string' ? existingId : null) ?? randomUUID();
  res.setHeader(REQUEST_ID_HEADER, req.id);
  next();
}
