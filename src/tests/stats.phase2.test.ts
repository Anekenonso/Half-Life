import { describe, expect, it } from 'vitest';
import { ALIVE_PRESETS } from '../lib/config';
import type { Registry, TokenRecord } from '../lib/registry';
import { computeCompare, computeSurvivors, computeTokenDetail } from '../lib/stats';

function makeToken(overrides: Partial<TokenRecord> & { mint: string; dex: string }): TokenRecord {
  const born = 1_700_000_000;
  return {
    mint: overrides.mint,
    sym: overrides.sym ?? 'TOK',
    dex: overrides.dex,
    pool: overrides.pool ?? 'pool-' + overrides.mint,
    born: overrides.born ?? born,
    seen: overrides.seen ?? born + 300,
    m0: overrides.m0 ?? { res: 2500, tx1h: 20, vol1h: 500 },
    grad: overrides.grad ?? null,
    chk: overrides.chk ?? born + 10 * 3600,
    last: overrides.last ?? { res: 3000, vol24: 1500 },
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
    updated: 1_700_036_000,
    runs: 10,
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

describe('computeSurvivors', () => {
  it('filters out dead tokens for the selected preset and sorts by res, vol24, and age', () => {
    const born = 1_700_000_000;
    const reg = makeRegistry([
      makeToken({
        mint: 'mintA',
        dex: 'pump-fun',
        chk: born + 20 * 3600,
        last: { res: 1200, vol24: 8000 },
        d: {
          strict: { k: 1, dead: born + 5 * 3600 },
          default: { k: 0, dead: null },
          loose: { k: 0, dead: null },
        },
      }),
      makeToken({
        mint: 'mintB',
        dex: 'pump-fun',
        chk: born + 5 * 3600,
        last: { res: 9000, vol24: 500 },
      }),
      makeToken({
        mint: 'mintC',
        dex: 'meteora-dbc',
        chk: born + 30 * 3600,
        last: { res: 4000, vol24: 2000 },
      }),
    ]);

    const byRes = computeSurvivors(reg, { lp: 'all', preset: 'default', sort: 'res' });
    expect(byRes.total).toBe(3);
    expect(byRes.items.map((r) => r.mint)).toEqual(['mintB', 'mintC', 'mintA']);

    const byVol = computeSurvivors(reg, { lp: 'all', preset: 'default', sort: 'vol24' });
    expect(byVol.items.map((r) => r.mint)).toEqual(['mintA', 'mintC', 'mintB']);

    const byAge = computeSurvivors(reg, { lp: 'all', preset: 'default', sort: 'age' });
    expect(byAge.items.map((r) => r.mint)).toEqual(['mintC', 'mintA', 'mintB']);

    const strictPump = computeSurvivors(reg, { lp: 'pump-fun', preset: 'strict', sort: 'res' });
    expect(strictPump.total).toBe(1);
    expect(strictPump.items[0].mint).toBe('mintB');
  });
});

describe('computeTokenDetail', () => {
  it('returns null for unknown mint and full preset breakdown for known mint', () => {
    const born = 1_700_000_000;
    const reg = makeRegistry([
      makeToken({
        mint: 'mintX',
        dex: 'pump-fun',
        chk: born + 12 * 3600,
        d: {
          strict: { k: 1, dead: born + 4 * 3600 },
          default: { k: 1, dead: null },
          loose: { k: 0, dead: null },
        },
      }),
    ]);

    expect(computeTokenDetail(reg, 'missing', 'default')).toBeNull();

    const detail = computeTokenDetail(reg, 'mintX', 'default');
    expect(detail).not.toBeNull();
    // One strike under Default means at risk, even though latest metrics meet the rule.
    expect(detail!.status).toBe('at-risk');
    expect(detail!.ageHours).toBe(12);
    expect(detail!.presets.strict.status).toBe('dead');
    expect(detail!.presets.strict.deadAgeHours).toBe(4);
    expect(detail!.presets.default.k).toBe(1);
    // Cohort has n=1 < 30, so conditional24h.odds must be null
    expect(detail!.conditional24h.odds).toBeNull();
  });
});

describe('computeCompare', () => {
  it('returns one row per configured launchpad with cohort counts', () => {
    const reg = makeRegistry([
      makeToken({ mint: 'm1', dex: 'pump-fun', grad: 1_700_005_000 }),
      makeToken({ mint: 'm2', dex: 'pump-fun', grad: null }),
      makeToken({ mint: 'm3', dex: 'meteora-dbc', grad: null }),
    ]);

    const rows = computeCompare(reg, 'default');
    expect(rows).toHaveLength(2);
    expect(rows[0].lp).toBe('pump-fun');
    expect(rows[0].n).toBe(2);
    expect(rows[0].gradPct).toBe(50);
    expect(rows[1].lp).toBe('meteora-dbc');
    expect(rows[1].n).toBe(1);
  });
});
