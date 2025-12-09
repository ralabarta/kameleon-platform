import pino, { type Logger as PinoLogger } from 'pino';

const nodeEnv = process.env['NODE_ENV'] ?? 'development';
const isProduction = nodeEnv === 'production';
const isTest = nodeEnv === 'test';

export const logger: PinoLogger = pino({
  level: process.env['LOG_LEVEL'] ?? (isTest ? 'silent' : 'info'),
  ...(isProduction ? {} : { 
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'HH:MM:ss',
        ignore: 'pid,hostname',
      },
    },
  }),
  formatters: {
    level: (label: string) => ({ level: label }),
  },
  base: {
    service: process.env['SERVICE_NAME'] ?? 'api',
    env: nodeEnv,
  },
});

/**
 * Crea un logger hijo con bindings adicionales.
 * Útil para añadir requestId, userId, etc.
 */
export function createChildLogger(bindings: Record<string, unknown>): PinoLogger {
  return logger.child(bindings);
}

export type Logger = PinoLogger;
