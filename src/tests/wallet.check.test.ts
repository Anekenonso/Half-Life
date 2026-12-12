import { describe, expect, it } from 'vitest';
import type { ParsedTokenMetrics } from '../lib/coingecko';
import { ALIVE_PRESETS } from '../lib/config';
import type { Registry, TokenRecord } from '../lib/registry';
import { evaluateWalletHoldings, isValidSolanaAddress } from '../lib/wallet';

function makeToken(overrides: Partial<TokenRecord> & { mint: string; dex: string }): TokenRecord {
  const born = 1_700_000_000;
  return {
    mint: overrides.mint,
    sym: overrides.sym ?? 'COHORT',
    dex: overrides.dex,
    pool: 'pool-' + overrides.mint,
    born: overrides.born ?? born,
    seen: born + 120,
    m0: { res: 2500, tx1h: 12, vol1h: 400 },
    grad: overrides.grad ?? null,
    chk: overrides.chk ?? born + 12 * 3600,
    last: overrides.last ?? { res: 4200, vol24: 1800 },
    d: overrides.d ?? {
      strict: { k: 0, dead: null },
      default: { k: 0, dead: null },
      loose: { k: 0, dead: null },
    },
  };
}

function makeRegistry(tokens: TokenRecord[]): Registry {
  const map: Record<string, TokenRecord> = {};
  for (const t of tokens) map[t.mint] = t;
  return {
    v: 1,
    started: 1_700_000_000,
    updated: 1_700_043_200,
    runs: 12,
    cfg: {
      alive: ALIVE_PRESETS,
      maxFollowDays: 14,
      entryMaxAgeMin: 60,
      samplePerRunPerDex: 15,
    },
    launchpads: ['pump-fun', 'meteora-dbc'],
    tokens: map,
  };
}

describe('isValidSolanaAddress', () => {
  it('validates real base58 Solana public keys and rejects malformed strings', () => {
    expect(isValidSolanaAddress('7CdsA7LRfTZ7SdUezifZBgei1Vv2yR8KTcZqMdi2rEYW')).toBe(true);
    expect(isValidSolanaAddress('not-a-solana-address')).toBe(false);
    expect(isValidSolanaAddress('')).toBe(false);
  });
});

describe('evaluateWalletHoldings', () => {
  it('classifies cohort tokens, external CoinGecko launchpad tokens, and unknown SPL tokens', () => {
    const born = 1_700_000_000;
    const reg = makeRegistry([
      makeToken({
        mint: 'cohortAliveMint',
        dex: 'pump-fun',
        chk: born + 10 * 3600,
      }),
      makeToken({
        mint: 'cohortDeadMint',
        dex: 'pump-fun',
        d: {
          strict: { k: 1, dead: born + 2 * 3600 },
          default: { k: 1, dead: born + 3 * 3600 },
          loose: { k: 0, dead: null },
        },
      }),
    ]);

    const external = new Map<string, ParsedTokenMetrics>([
      [
        'extLaunchpadAlive',
        {
          mint: 'extLaunchpadAlive',
          symbol: 'EXT',
          imageUrl: 'https://assets.geckoterminal.com/ext.png',
          reserveUsd: 12000,
          volume24hUsd: 8500,
          graduatedAtSec: 1_700_010_000,
migratedDestinationPoolAddress: null,
          earliestPoolCreatedAtSec: 1_700_000_000,
          topPoolDexIds: ['pumpswap'],
          hasLaunchpadDetails: true,
        },
      ],
      [
        'extDeadNonLp',
        {
          mint: 'extDeadNonLp',
          symbol: 'DUST',
          imageUrl: null,
          reserveUsd: 25,
          volume24hUsd: 0,
          graduatedAtSec: null,
migratedDestinationPoolAddress: null,
          earliestPoolCreatedAtSec: null,
          topPoolDexIds: ['raydium'],
          hasLaunchpadDetails: false,
        },
      ],
    ]);

    const result = evaluateWalletHoldings(
      [
        { mint: 'unknownMint', uiAmount: 5, program: 'spl' },
        { mint: 'extDeadNonLp', uiAmount: 100, program: 'spl' },
        { mint: 'extLaunchpadAlive', uiAmount: 2500, program: 'token-2022' },
        { mint: 'cohortDeadMint', uiAmount: 1000, program: 'token-2022' },
        { mint: 'cohortAliveMint', uiAmount: 500, program: 'token-2022' },
      ],
      reg,
      'default',
      external
    );

    expect(result.summary).toEqual({
      totalHeld: 5,
      cohortCount: 2,
      launchpadCount: 3,
      aliveCount: 2,
      atRiskCount: 1,
      deadCount: 1,
      unknownCount: 1,
    });

    // Sorted: cohort tokens first, then launchpad tokens, then by reserve
    expect(result.items[0].mint).toBe('cohortAliveMint');
    expect(result.items[0].inCohort).toBe(true);
    expect(result.items[0].status).toBe('alive');
    // Cohort has n=2 < 30, so conditional24hOdds is null
    expect(result.items[0].conditional24hOdds).toBeNull();

    expect(result.items[1].mint).toBe('cohortDeadMint');
    expect(result.items[1].status).toBe('dead');

    expect(result.items[2].mint).toBe('extLaunchpadAlive');
    expect(result.items[2].inCohort).toBe(false);
    expect(result.items[2].isLaunchpadToken).toBe(true);
    expect(result.items[2].status).toBe('alive');

    expect(result.items[3].mint).toBe('extDeadNonLp');
    // Below the alive rule at the latest check is at risk, not confirmed dead.
    expect(result.items[3].status).toBe('at-risk');

    expect(result.items[4].mint).toBe('unknownMint');
    expect(result.items[4].status).toBe('unknown');
  });

  it('computes ageHours and conditional24hOdds for live-looked-up launchpad tokens when cohort is mature', () => {
    const born = 1_700_000_000;
    const cohortTokens: TokenRecord[] = [];
    for (let i = 0; i < 35; i++) {
      cohortTokens.push(
        makeToken({
          mint: `cohort-${i}`,
          dex: 'pump-fun',
          born,
          chk: born + 48 * 3600,
        })
      );
    }
    const reg = makeRegistry(cohortTokens);
    const nowSec = born + 10 * 3600;

    const external = new Map<string, ParsedTokenMetrics>([
      [
        'extLiveLaunchpad',
        {
          mint: 'extLiveLaunchpad',
          symbol: 'LIVE',
          imageUrl: null,
          reserveUsd: 5000,
          volume24hUsd: 2000,
          graduatedAtSec: null,
migratedDestinationPoolAddress: null,
          earliestPoolCreatedAtSec: born + 2 * 3600,
          topPoolDexIds: ['pump-fun'],
          hasLaunchpadDetails: true,
        },
      ],
    ]);

    const result = evaluateWalletHoldings(
      [{ mint: 'extLiveLaunchpad', uiAmount: 100, program: 'token-2022' }],
      reg,
      'default',
      external,
      nowSec
    );

    expect(result.items[0].ageHours).toBeCloseTo(8, 4);
    expect(result.items[0].conditional24hOdds).toBe(1);
    expect(result.items[0].conditionalCohort).toBe('pump-fun');
  });
});
