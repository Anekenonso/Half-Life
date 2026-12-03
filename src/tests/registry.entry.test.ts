import { describe, expect, it } from 'vitest';
import { shouldEnter, type TokenRecord } from '../lib/registry';

describe('registry entry rule (shouldEnter)', () => {
  const now = 1_700_010_000;

  it('accepts a token at 59 minutes old', () => {
    expect(shouldEnter({ mint: 'MintA', bornSec: now - 59 * 60 }, now, {})).toBe(true);
  });

  it('rejects a token at 61 minutes old', () => {
    expect(shouldEnter({ mint: 'MintB', bornSec: now - 61 * 60 }, now, {})).toBe(false);
  });

  it('rejects an already registered token', () => {
    const existing: Record<string, TokenRecord> = {
      MintA: {
        mint: 'MintA',
        sym: 'A',
        dex: 'pump-fun',
        pool: 'PoolA',
        born: now - 100,
        seen: now - 50,
        m0: { res: 0, tx1h: 0, vol1h: 0 },
        grad: null,
        chk: now - 50,
        last: { res: 0, vol24: 0 },
        d: {
          strict: { k: 0, dead: null },
          default: { k: 0, dead: null },
          loose: { k: 0, dead: null },
        },
      },
    };
    expect(shouldEnter({ mint: 'MintA', bornSec: now - 100 }, now, existing)).toBe(false);
  });
});
