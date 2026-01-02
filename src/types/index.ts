/**
 * ═══════════════════════════════════════════════════════════════════
 * 🛡️ WALLET PROTECT - Type Definitions
 * ═══════════════════════════════════════════════════════════════════
 */

import { Follower, LaunchLog, LaunchStatus } from '@prisma/client';

export type { Follower, LaunchLog, LaunchStatus };

export interface TokenMetadata {
  name: string;
  symbol: string;
  description: string;
  image: string;
  twitter: string;
  showName: boolean;
  createdOn: string;
}

export interface LaunchResult {
  success: boolean;
  tokenAddress?: string;
  tokenName?: string;
  tokenSymbol?: string;
  metadataUri?: string;
  txSignature?: string;
  pumpUrl?: string;
  error?: string;
}

export interface HealthResponse {
  status: 'operational' | 'degraded' | 'offline';
  engine: string;
  version: string;
  timestamp: string;
  checks: {
    database: 'healthy' | 'unhealthy';
    engine: 'running' | 'stopped';
  };
}

export interface StatusResponse {
  engine: {
    running: boolean;
    launchEnabled: boolean;
    target: string;
    pollInterval: number;
  };
  scanner: {
    isRunning: boolean;
    isScanning: boolean;
    isAuthenticated: boolean;
  };
  stats: {
    followers: { total: number; launched: number; pending: number; failed: number };
    launches: { totalLaunches: number; totalFailed: number; lastPollAt: Date | null };
  };
  lastLaunch: {
    follower: string;
    token: { name: string | null; symbol: string | null; address: string | null };
    pumpUrl: string | null;
    timestamp: Date | null;
  } | null;
  uptime: number;
}

export type LaunchAction =
  | 'DETECTED'
  | 'LAUNCH_STARTED'
  | 'IPFS_UPLOADED'
  | 'TX_SUBMITTED'
  | 'LAUNCH_SUCCESS'
  | 'LAUNCH_FAILED'
  | 'RETRY_SCHEDULED';
