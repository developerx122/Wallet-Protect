/**
 * ═══════════════════════════════════════════════════════════════════
 * 🛡️ WALLET PROTECT - Fastify Server
 * ═══════════════════════════════════════════════════════════════════
 */

import Fastify, { FastifyInstance } from 'fastify';
import { registerRoutes } from './routes/index.js';
import { logger } from './lib/logger.js';
import { config } from './config/index.js';

export async function buildServer(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: config.env === 'development' ? {
      transport: {
        target: 'pino-pretty',
        options: { colorize: true },
      },
    } : true,
    trustProxy: true,
  });

  // Error handler
  app.setErrorHandler((error, request, reply) => {
    logger.error({ err: error, url: request.url }, 'Request error');
    const statusCode = error.statusCode ?? 500;
    reply.status(statusCode).send({
      error: true,
      message: statusCode === 500 ? 'Internal Server Error' : error.message,
    });
  });

  // Not found handler
  app.setNotFoundHandler((request, reply) => {
    reply.status(404).send({
      error: true,
      message: `Route ${request.method} ${request.url} not found`,
    });
  });

  // Register routes
  await registerRoutes(app);

  return app;
}
