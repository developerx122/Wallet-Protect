/**
 * 🛡️ WALLET PROTECT - Metadata Tests
 */

import { describe, it, expect, vi } from 'vitest';
import { generateMetadata } from '../src/lib/metadata.js';
import { Follower, LaunchStatus } from '@prisma/client';

vi.mock('../src/config/index.js', () => ({
  config: {
    token: { description: 'Test', logoUrl: 'https://example.com/logo.png' },
  },
}));

describe('Metadata Generation', () => {
  const mockFollower = (username: string): Follower => ({
    id: 'test-id',
    username,
    displayName: null,
    profileUrl: `https://x.com/${username}`,
    avatarUrl: null,
    twitterId: null,
    detectedAt: new Date(),
    status: 'pending' as LaunchStatus,
    launchedAt: null,
    tokenAddress: null,
    tokenName: null,
    tokenSymbol: null,
    metadataUri: null,
    txSignature: null,
    pumpUrl: null,
    errorMessage: null,
    retryCount: 0,
    lastRetryAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  it('generates valid token name', () => {
    const metadata = generateMetadata(mockFollower('cryptofan'));
    expect(metadata.name).toBe('WP_CRYPTOFAN');
    expect(metadata.name.length).toBeLessThanOrEqual(32);
  });

  it('generates valid symbol', () => {
    const metadata = generateMetadata(mockFollower('cryptofan'));
    expect(metadata.symbol).toBe('WCRYPTOFAN');
    expect(metadata.symbol.length).toBeLessThanOrEqual(10);
  });

  it('handles special characters', () => {
    const metadata = generateMetadata(mockFollower('crypto_fan_123!'));
    expect(metadata.name).toBe('WP_CRYPTOFAN123');
  });

  it('truncates long usernames', () => {
    const metadata = generateMetadata(mockFollower('verylongusernamethatexceedslimits'));
    expect(metadata.name.length).toBeLessThanOrEqual(32);
    expect(metadata.symbol.length).toBeLessThanOrEqual(10);
  });

  it('includes twitter link', () => {
    const metadata = generateMetadata(mockFollower('testuser'));
    expect(metadata.twitter).toBe('https://x.com/testuser');
  });
});
