import { describe, expect, it } from 'vitest';
import { applyCheck, type StrikeState } from '../lib/alive';
import type { PresetKey } from '../lib/config';

const freshState = (): Record<PresetKey, StrikeState> => ({
  strict: { k: 0, dead: null },
  default: { k: 0, dead: null },
  loose: { k: 0, dead: null },
});

describe('two-strike death logic', () => {
  it('resets strike when one dead check is followed by an alive check', () => {
    const t0 = 1_700_000_000;
    const afterDead = applyCheck(freshState(), { strict: false, default: false, loose: false }, t0);
    expect(afterDead.default.k).toBe(1);
    expect(afterDead.default.dead).toBeNull();

    const afterAlive = applyCheck(afterDead, { strict: true, default: true, loose: true }, t0 + 3600);
    expect(afterAlive.default).toEqual({ k: 0, dead: null });
  });

  it('sets dead to the first dead check time after two consecutive dead checks >= 50 min apart', () => {
    const t0 = 1_700_000_000;
    const after1 = applyCheck(freshState(), { strict: false, default: false, loose: true }, t0);
    // Too soon (30 min): stays at strike 1
    const tooSoon = applyCheck(after1, { strict: false, default: false, loose: true }, t0 + 1800);
    expect(tooSoon.default.dead).toBeNull();
    expect(tooSoon.default.k).toBe(1);

    // >= 50 min (3600s): deadAt = t0
    const after2 = applyCheck(tooSoon, { strict: false, default: false, loose: true }, t0 + 3600);
    expect(after2.default.dead).toBe(t0);
    expect(after2.strict.dead).toBe(t0);
    expect(after2.loose).toEqual({ k: 0, dead: null });

    // Absorbing: subsequent alive check does not revive
    const afterReviveAttempt = applyCheck(after2, { strict: true, default: true, loose: true }, t0 + 7200);
    expect(afterReviveAttempt.default.dead).toBe(t0);
  });

  it('does not add or reset a strike on missing data (null)', () => {
    const t0 = 1_700_000_000;
    const after1 = applyCheck(freshState(), { strict: false, default: false, loose: false }, t0);
    const afterMissing = applyCheck(after1, { strict: null, default: null, loose: null }, t0 + 3600);
    expect(afterMissing.default.k).toBe(1);
    expect(afterMissing.default.dead).toBeNull();
    expect(afterMissing.default.firstDeadAt).toBe(t0);
  });
});
