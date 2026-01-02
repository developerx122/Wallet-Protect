#!/usr/bin/env tsx
/**
 * ═══════════════════════════════════════════════════════════════════
 * 🛡️ WALLET PROTECT - Retry Failed Launches
 * ═══════════════════════════════════════════════════════════════════
 * Usage: pnpm retry-failed [--dry-run] [--limit=N]
 */

import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function retryFailed(): Promise<void> {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const limit = parseInt(args.find((a) => a.startsWith('--limit='))?.split('=')[1] || '100', 10);
  const maxRetries = parseInt(process.env.MAX_RETRY_ATTEMPTS || '3', 10);

  console.log('═══════════════════════════════════════════════════════');
  console.log('🛡️ WALLET PROTECT - Retry Failed Launches');
  console.log('═══════════════════════════════════════════════════════');
  console.log(`Mode: ${dryRun ? 'DRY RUN' : 'LIVE'} | Limit: ${limit}`);

  const failed = await prisma.follower.findMany({
    where: { status: 'failed', retryCount: { lt: maxRetries } },
    orderBy: { detectedAt: 'asc' },
    take: limit,
    select: { id: true, username: true, retryCount: true, errorMessage: true },
  });

  console.log(`\n📊 Found ${failed.length} eligible for retry\n`);

  if (failed.length === 0 || dryRun) {
    if (dryRun) console.log('🔍 DRY RUN - no changes made');
    return;
  }

  for (const f of failed) {
    await prisma.follower.update({
      where: { id: f.id },
      data: { status: 'pending', errorMessage: null },
    });
    await prisma.launchLog.create({
      data: { followerId: f.id, action: 'RETRY_SCHEDULED', details: { previousRetryCount: f.retryCount } },
    });
    console.log(`✅ Reset @${f.username}`);
  }

  console.log(`\n✅ Reset ${failed.length} followers to pending`);
}

retryFailed()
  .catch((e) => { console.error('❌ Failed:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
