/**
 * ═══════════════════════════════════════════════════════════════════
 * 🛡️ WALLET PROTECT - Engine Entry
 * ═══════════════════════════════════════════════════════════════════
 */

import { startScanner, stopScanner } from './scanner.js';
import { logger } from '../lib/logger.js';

let isRunning = false;

export async function startEngine(): Promise<void> {
  if (isRunning) {
    logger.warn('Engine is already running');
    return;
  }

  logger.info('🔥 Starting Wallet Protect engine...');
  await startScanner();
  isRunning = true;
  logger.info('✅ Engine started successfully');
}

export async function stopEngine(): Promise<void> {
  if (!isRunning) {
    logger.warn('Engine is not running');
    return;
  }

  logger.info('🛑 Stopping engine...');
  await stopScanner();
  isRunning = false;
  logger.info('✅ Engine stopped');
}

export function isEngineRunning(): boolean {
  return isRunning;
}

export { processLaunch, retryFailedLaunch } from './launcher.js';
