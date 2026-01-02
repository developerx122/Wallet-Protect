/**
 * ═══════════════════════════════════════════════════════════════════
 * 🛡️ WALLET PROTECT - Follower Scanner
 * ═══════════════════════════════════════════════════════════════════
 */

import { Scraper } from '@the-convocation/twitter-scraper';
import { prisma } from '../db/index.js';
import { config } from '../config/index.js';
import { logger, createChildLogger } from '../lib/logger.js';
import { processLaunch } from './launcher.js';

const scannerLogger = createChildLogger({ component: 'scanner' });

let scraper: Scraper | null = null;
let pollInterval: NodeJS.Timeout | null = null;
let isScanning = false;

async function initializeScraper(): Promise<void> {
  scraper = new Scraper();

  if (config.twitter.cookies) {
    const cookies = config.twitter.cookies.split(';').map((cookie) => {
      const [name, value] = cookie.trim().split('=');
      return {
        name: name?.trim() ?? '',
        value: value?.trim() ?? '',
        domain: '.x.com',
        path: '/',
        secure: true,
        httpOnly: true,
        sameSite: 'Lax' as const,
      };
    });
    await scraper.setCookies(cookies);
    scannerLogger.info('✅ Authenticated with cookies');
  } else if (config.twitter.username && config.twitter.password) {
    await scraper.login(
      config.twitter.username,
      config.twitter.password,
      config.twitter.email,
      config.twitter.twoFactorSecret
    );
    scannerLogger.info('✅ Authenticated with credentials');
  } else {
    throw new Error('No authentication method configured');
  }

  const isLoggedIn = await scraper.isLoggedIn();
  if (!isLoggedIn) {
    throw new Error('Failed to authenticate with X');
  }
}

async function scanFollowers(): Promise<void> {
  if (isScanning || !scraper) return;

  isScanning = true;
  const startTime = Date.now();

  try {
    scannerLogger.debug(`🔍 Scanning @${config.twitter.handle}...`);

    const followers = scraper.getFollowers(config.twitter.handle, config.fetchLimit);
    let newCount = 0;

    for await (const follower of followers) {
      if (!follower.username) continue;

      const existing = await prisma.follower.findUnique({
        where: { username: follower.username },
      });

      if (!existing) {
        newCount++;
        scannerLogger.info(`🆕 New follower: @${follower.username}`);

        const record = await prisma.follower.create({
          data: {
            username: follower.username,
            displayName: follower.name ?? null,
            profileUrl: `https://x.com/${follower.username}`,
            avatarUrl: follower.avatar ?? null,
            twitterId: follower.userId ?? null,
          },
        });

        await prisma.launchLog.create({
          data: {
            followerId: record.id,
            action: 'DETECTED',
            details: { displayName: follower.name, avatar: follower.avatar },
          },
        });

        processLaunch(record.id).catch((error) => {
          scannerLogger.error({ followerId: record.id, error: error.message }, 'Launch failed');
        });
      }
    }

    if (newCount > 0) {
      scannerLogger.info(`✨ Found ${newCount} new follower(s) in ${Date.now() - startTime}ms`);
    }
  } catch (error) {
    scannerLogger.error({ error }, '❌ Scan failed');
  } finally {
    isScanning = false;
  }
}

export async function startScanner(): Promise<void> {
  await initializeScraper();
  await scanFollowers();
  
  pollInterval = setInterval(scanFollowers, config.pollIntervalMs);
  
  scannerLogger.info({
    handle: config.twitter.handle,
    pollInterval: `${config.pollIntervalMs}ms`,
  }, '✅ Scanner started');
}

export async function stopScanner(): Promise<void> {
  if (pollInterval) {
    clearInterval(pollInterval);
    pollInterval = null;
  }
  if (scraper) {
    await scraper.logout();
    scraper = null;
  }
  scannerLogger.info('✅ Scanner stopped');
}

export function getScannerStatus() {
  return { isRunning: pollInterval !== null, isScanning, isAuthenticated: scraper !== null };
}
