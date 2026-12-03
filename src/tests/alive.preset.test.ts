import { describe, expect, it } from 'vitest';
import { evaluate } from '../lib/alive';

describe('alive presets evaluation', () => {
  it('evaluates exact thresholds as alive', () => {
    expect(evaluate({ reserveUsd: 5000, volume24hUsd: 1000 })).toEqual({
      strict: true,
      default: true,
      loose: true,
    });
    expect(evaluate({ reserveUsd: 1000, volume24hUsd: 100 })).toEqual({
      strict: false,
      default: true,
      loose: true,
    });
    expect(evaluate({ reserveUsd: 100, volume24hUsd: 10 })).toEqual({
      strict: false,
      default: false,
      loose: true,
    });
  });

  it('evaluates one below threshold as dead', () => {
    expect(evaluate({ reserveUsd: 4999.99, volume24hUsd: 1000 }).strict).toBe(false);
    expect(evaluate({ reserveUsd: 5000, volume24hUsd: 999.99 }).strict).toBe(false);
    expect(evaluate({ reserveUsd: 999.99, volume24hUsd: 100 }).default).toBe(false);
    expect(evaluate({ reserveUsd: 1000, volume24hUsd: 99.99 }).default).toBe(false);
    expect(evaluate({ reserveUsd: 99.99, volume24hUsd: 10 }).loose).toBe(false);
    expect(evaluate({ reserveUsd: 100, volume24hUsd: 9.99 }).loose).toBe(false);
  });

  it('returns null when either field is null (never alive or dead)', () => {
    expect(evaluate({ reserveUsd: null, volume24hUsd: 5000 })).toEqual({
      strict: null,
      default: null,
      loose: null,
    });
    expect(evaluate({ reserveUsd: 5000, volume24hUsd: null })).toEqual({
      strict: null,
      default: null,
      loose: null,
    });
  });
});
