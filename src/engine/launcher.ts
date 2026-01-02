/**
 * ═══════════════════════════════════════════════════════════════════
 * 🛡️ WALLET PROTECT - Token Launcher
 * ═══════════════════════════════════════════════════════════════════
 */

import { Transaction } from '@solana/web3.js';
import { prisma } from '../db/index.js';
import { config } from '../config/index.js';
import { logger, createChildLogger } from '../lib/logger.js';
import { generateMetadata, uploadToIPFS } from '../lib/metadata.js';
import {
  buildCreateInstruction,
  getConnection,
  getDeployerKeypair,
  sendAndConfirmTransaction,
} from '../lib/pumpfun.js';

const launcherLogger = createChildLogger({ component: 'launcher' });

async function logAction(followerId: string, action: string, details?: Record<string, unknown>): Promise<void> {
  await prisma.launchLog.create({
    data: { followerId, action, details: details ?? null },
  });
}

export async function processLaunch(followerId: string): Promise<void> {
  const startTime = Date.now();

  const follower = await prisma.follower.findUnique({ where: { id: followerId } });
  if (!follower) throw new Error(`Follower not found: ${followerId}`);
  if (follower.status === 'launched') {
    launcherLogger.warn({ followerId }, 'Already launched, skipping');
    return;
  }

  launcherLogger.info({ username: follower.username }, '🚀 Starting launch...');

  await prisma.follower.update({
    where: { id: followerId },
    data: { status: 'processing' },
  });
  await logAction(followerId, 'LAUNCH_STARTED');

  try {
    // Generate metadata
    const metadata = generateMetadata(follower);
    launcherLogger.debug({ name: metadata.name, symbol: metadata.symbol }, '📝 Metadata generated');

    // Upload to IPFS
    const metadataUri = await uploadToIPFS(metadata);
    await logAction(followerId, 'IPFS_UPLOADED', { uri: metadataUri });

    // Build transaction
    const connection = getConnection();
    const deployer = getDeployerKeypair();
    const { instruction, tokenMint, mintKeypair } = await buildCreateInstruction({
      deployer: deployer.publicKey,
      name: metadata.name,
      symbol: metadata.symbol,
      uri: metadataUri,
    });

    const transaction = new Transaction().add(instruction);
    await logAction(followerId, 'TX_SUBMITTED', { mint: tokenMint.toBase58() });

    // Send transaction
    const signature = await sendAndConfirmTransaction(connection, transaction, [deployer, mintKeypair]);

    // Update database
    const pumpUrl = `https://pump.fun/${tokenMint.toBase58()}`;
    await prisma.follower.update({
      where: { id: followerId },
      data: {
        status: 'launched',
        launchedAt: new Date(),
        tokenAddress: tokenMint.toBase58(),
        tokenName: metadata.name,
        tokenSymbol: metadata.symbol,
        metadataUri,
        txSignature: signature,
        pumpUrl,
        errorMessage: null,
      },
    });

    await logAction(followerId, 'LAUNCH_SUCCESS', {
      tokenAddress: tokenMint.toBase58(),
      signature,
      pumpUrl,
    });

    launcherLogger.info({
      username: follower.username,
      token: metadata.symbol,
      address: tokenMint.toBase58(),
      duration: `${Date.now() - startTime}ms`,
    }, '🚀 LAUNCH SUCCESS');

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    await prisma.follower.update({
      where: { id: followerId },
      data: {
        status: 'failed',
        errorMessage,
        retryCount: { increment: 1 },
        lastRetryAt: new Date(),
      },
    });

    await logAction(followerId, 'LAUNCH_FAILED', { error: errorMessage });
    launcherLogger.error({ username: follower.username, error: errorMessage }, '❌ Launch failed');
    throw error;
  }
}

export async function retryFailedLaunch(followerId: string): Promise<void> {
  const follower = await prisma.follower.findUnique({ where: { id: followerId } });
  if (!follower) throw new Error(`Follower not found: ${followerId}`);
  if (follower.status !== 'failed') throw new Error(`Cannot retry: status is ${follower.status}`);
  if (follower.retryCount >= config.maxRetryAttempts) {
    throw new Error(`Max retry attempts (${config.maxRetryAttempts}) exceeded`);
  }

  launcherLogger.info({ username: follower.username, retryCount: follower.retryCount }, '🔄 Retrying...');

  await prisma.follower.update({
    where: { id: followerId },
    data: { status: 'pending', errorMessage: null },
  });

  await logAction(followerId, 'RETRY_SCHEDULED', { previousRetryCount: follower.retryCount });
  await processLaunch(followerId);
}

export async function getLaunchStats() {
  const stats = await prisma.systemState.findUnique({ where: { id: 'singleton' } });
  return {
    totalLaunches: stats?.totalLaunches ?? 0,
    totalFailed: stats?.totalFailed ?? 0,
    lastPollAt: stats?.lastPollAt ?? null,
  };
}
