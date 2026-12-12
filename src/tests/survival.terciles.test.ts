import { describe, expect, it } from 'vitest';
import { computeEarlySignal } from '../lib/survival';
import { createEmptyRegistry, type TokenRecord } from '../lib/registry';

function makeToken(mint: string, tx1h: number, deadAtHours: number | null, ageHours: number): TokenRecord {
  const born = 1_700_000_000;
  return {
    mint,
    sym: mint,
    dex: 'pump-fun',
    pool: `pool_${mint}`,
    born,
    seen: born + 300,
    m0: { res: 1000, tx1h, vol1h: 500 },
    grad: null,
    chk: born + ageHours * 3600,
    last: { res: 1000, vol24: 500 },
    d: {
      strict: { k: 0, dead: deadAtHours !== null ? born + deadAtHours * 3600 : null },
      default: { k: 0, dead: deadAtHours !== null ? born + deadAtHours * 3600 : null },
      loose: { k: 0, dead: deadAtHours !== null ? born + deadAtHours * 3600 : null },
    },
  };
}

describe('early-signal tercile finding rule', () => {
  it('returns "No clear difference yet" when cohort is small or CIs overlap', () => {
    const reg = createEmptyRegistry(1_700_000_000, ['pump-fun']);
    for (let i = 0; i < 15; i++) {
      reg.tokens[`t${i}`] = makeToken(`t${i}`, i + 1, i % 2 === 0 ? 12 : null, 48);
    }
    const res = computeEarlySignal(reg, 'default', 'all', 30);
    expect(res.finding).toBe('No clear difference yet (cohort still maturing)');
  });

  it('reports multiplier only when high and low 24h CIs separate and both have n >= 30', () => {
    const reg = createEmptyRegistry(1_700_000_000, ['pump-fun']);
    // 35 low-tx tokens: 30 die at 12h, 5 survive 48h -> S_low(24) ~ 5/35 = 0.143 (Wait: atRisk at 24h must be >= 30? Wait: atRisk at 24h is 5 if 30 died at 12h! So let's keep 35 alive at 24h or test minAtRisk=5 vs 30)
    // Wait: if 30 die at 12h and 30 survive 48h (60 in low tercile), atRisk at 24h = 30!
    for (let i = 0; i < 30; i++) {
      reg.tokens[`low_dead_${i}`] = makeToken(`low_dead_${i}`, 2, 12, 48);
      reg.tokens[`low_alive_${i}`] = makeToken(`low_alive_${i}`, 3, null, 48);
    }
    for (let i = 0; i < 60; i++) {
      reg.tokens[`mid_${i}`] = makeToken(`mid_${i}`, 20, i < 15 ? 12 : null, 48);
    }
    for (let i = 0; i < 60; i++) {
      reg.tokens[`high_${i}`] = makeToken(`high_${i}`, 100, i < 3 ? 12 : null, 48);
    }

    const res = computeEarlySignal(reg, 'default', 'all', 30);
    // Low: S(24) = 0.5, High: S(24) = 57/60 = 0.95 -> ratio = 1.9
    expect(res.finding).toBe('Tokens with high activity by first sight were 1.9 times as likely to be alive at 24h');
  });
});
