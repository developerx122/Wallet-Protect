/**
 * ═══════════════════════════════════════════════════════════════════
 * 🛡️ WALLET PROTECT - Logger
 * ═══════════════════════════════════════════════════════════════════
 */

import pino from 'pino';

const isDevelopment = process.env.NODE_ENV !== 'production';
const logLevel = process.env.LOG_LEVEL || 'info';

export const logger = pino({
  level: logLevel,
  transport: isDevelopment
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
        },
      }
    : undefined,
  base: { service: 'wallet-protect' },
});

export function createChildLogger(context: Record<string, unknown>) {
  return logger.child(context);
}
