/**
 * ═══════════════════════════════════════════════════════════════════
 * 🛡️ WALLET PROTECT - Token Metadata
 * ═══════════════════════════════════════════════════════════════════
 */

import fs from 'fs/promises';
import { Follower } from '@prisma/client';
import { config } from '../config/index.js';
import { logger } from './logger.js';

export interface TokenMetadata {
  name: string;
  symbol: string;
  description: string;
  image: string;
  twitter: string;
  showName: boolean;
  createdOn: string;
}

const MAX_NAME_LENGTH = 32;
const MAX_SYMBOL_LENGTH = 10;

function sanitizeUsername(username: string): string {
  return username.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
}

export function generateMetadata(follower: Follower): TokenMetadata {
  const sanitized = sanitizeUsername(follower.username);
  
  const name = `WP_${sanitized}`.slice(0, MAX_NAME_LENGTH);
  const symbol = `W${sanitized.slice(0, MAX_SYMBOL_LENGTH - 1)}`;
  
  const description = [
    config.token.description,
    '',
    `🛡️ Protected: @${follower.username}`,
    follower.displayName ? `👤 ${follower.displayName}` : null,
  ].filter(Boolean).join('\n');

  logger.debug({ username: follower.username, name, symbol }, 'Generated metadata');

  return {
    name,
    symbol,
    description,
    image: config.token.logoUrl || '',
    twitter: `https://x.com/${follower.username}`,
    showName: true,
    createdOn: 'https://pump.fun',
  };
}

export async function uploadToIPFS(metadata: TokenMetadata): Promise<string> {
  const formData = new FormData();
  
  formData.append('name', metadata.name);
  formData.append('symbol', metadata.symbol);
  formData.append('description', metadata.description);
  formData.append('twitter', metadata.twitter);
  formData.append('showName', String(metadata.showName));
  
  if (config.token.logoPath) {
    const logoBuffer = await fs.readFile(config.token.logoPath);
    formData.append('file', new Blob([logoBuffer], { type: 'image/png' }), 'logo.png');
  } else if (config.token.logoUrl) {
    formData.append('image', config.token.logoUrl);
  }

  const response = await fetch('https://pump.fun/api/ipfs', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`IPFS upload failed: ${response.status} ${response.statusText}`);
  }

  const result = await response.json() as { metadataUri: string };
  logger.info({ metadataUri: result.metadataUri, name: metadata.name }, '📦 Metadata uploaded');
  
  return result.metadataUri;
}
