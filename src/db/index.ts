/**
 * ═══════════════════════════════════════════════════════════════════
 * 🛡️ WALLET PROTECT - Database Client
 * ═══════════════════════════════════════════════════════════════════
 */

import { PrismaClient } from '@prisma/client';
import { config } from '../config/index.js';
import { logger } from '../lib/logger.js';

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

function createPrismaClient(): PrismaClient {
  return new PrismaClient({
    log: config.env === 'development' 
      ? [{ level: 'query', emit: 'event' }, { level: 'error', emit: 'stdout' }]
      : [{ level: 'error', emit: 'stdout' }],
  });
}

export const prisma: PrismaClient = globalThis.__prisma ?? createPrismaClient();

if (config.env === 'development') {
  globalThis.__prisma = prisma;
}

export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    logger.error('Database health check failed:', error);
    return false;
  }
}

export async function getDatabaseStats() {
  const [total, launched, pending, failed] = await Promise.all([
    prisma.follower.count(),
    prisma.follower.count({ where: { status: 'launched' } }),
    prisma.follower.count({ where: { status: 'pending' } }),
    prisma.follower.count({ where: { status: 'failed' } }),
  ]);

  return { total, launched, pending, failed, processing: total - launched - pending - failed };
}
