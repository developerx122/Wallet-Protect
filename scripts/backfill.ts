#!/usr/bin/env tsx
/**
 * ═══════════════════════════════════════════════════════════════════
 * 🛡️ WALLET PROTECT - Backfill Script
 * ═══════════════════════════════════════════════════════════════════
 * Backfill existing followers without triggering launches
 * Usage: pnpm backfill
 */

import { Scraper } from '@the-convocation/twitter-scraper';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function backfill(): Promise<void> {
  console.log('═══════════════════════════════════════════════════════');
  console.log('🛡️ WALLET PROTECT - Follower Backfill');
  console.log('═══════════════════════════════════════════════════════');

  const handle = process.env.TARGET_HANDLE;
  if (!handle) {
    console.error('❌ TARGET_HANDLE required');
    process.exit(1);
  }

  console.log(`📋 Target: @${handle}`);
  
  const existingCount = await prisma.follower.count();
  console.log(`📊 Existing followers: ${existingCount}`);

  // Initialize scraper
  const scraper = new Scraper();
  
  if (process.env.X_SCRAPER_COOKIES) {
    const cookies = process.env.X_SCRAPER_COOKIES.split(';').map((c) => {
      const [name, value] = c.trim().split('=');
      return { name: name?.trim() ?? '', value: value?.trim() ?? '', domain: '.x.com', path: '/', secure: true, httpOnly: true, sameSite: 'Lax' as const };
    });
    await scraper.setCookies(cookies);
  } else if (process.env.X_SCRAPER_USERNAME && process.env.X_SCRAPER_PASSWORD) {
    await scraper.login(process.env.X_SCRAPER_USERNAME, process.env.X_SCRAPER_PASSWORD, process.env.X_SCRAPER_EMAIL, process.env.X_SCRAPER_2FA_SECRET);
  }

  console.log('✅ Authenticated');
  console.log('🔍 Fetching followers...\n');

  const maxFollowers = parseInt(process.env.BACKFILL_MAX_FOLLOWERS || '10000', 10);
  const followers = scraper.getFollowers(handle, maxFollowers);

  let processed = 0, added = 0, skipped = 0;
  const startTime = Date.now();

  for await (const follower of followers) {
    if (!follower.username) continue;
    processed++;

    const existing = await prisma.follower.findUnique({ where: { username: follower.username } });
    
    if (existing) {
      skipped++;
    } else {
      await prisma.follower.create({
        data: {
          username: follower.username,
          displayName: follower.name ?? null,
          profileUrl: `https://x.com/${follower.username}`,
          avatarUrl: follower.avatar ?? null,
          twitterId: follower.userId ?? null,
          status: 'skipped',
        },
      });
      added++;
    }

    if (processed % 100 === 0) {
      console.log(`   Processed: ${processed} | Added: ${added} | Skipped: ${skipped}`);
    }
  }

  console.log('\n═══════════════════════════════════════════════════════');
  console.log('✅ BACKFILL COMPLETE');
  console.log(`   Total: ${processed} | Added: ${added} | Skipped: ${skipped}`);
  console.log(`   Time: ${((Date.now() - startTime) / 1000).toFixed(1)}s`);
  console.log('═══════════════════════════════════════════════════════');

  await scraper.logout();
}

backfill()
  .catch((e) => { console.error('❌ Failed:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
