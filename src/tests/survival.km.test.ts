import { describe, expect, it } from 'vitest';
import { computeKM, evalKM } from '../lib/survival';

describe('Kaplan-Meier survival math', () => {
  // Hand-checked Test Vector 1 from Build-plan/03-METHODOLOGY.md
  const vector1: Array<{ durationHours: number; event: 0 | 1 }> = [
    { durationHours: 1, event: 1 },
    { durationHours: 2, event: 1 },
    { durationHours: 2, event: 1 },
    { durationHours: 3, event: 0 },
    { durationHours: 4, event: 1 },
    { durationHours: 5, event: 1 },
    { durationHours: 6, event: 0 },
    { durationHours: 8, event: 1 },
    { durationHours: 10, event: 0 },
    { durationHours: 12, event: 0 },
  ];

  it('reproduces Test Vector 1 to 4 decimals and median = 5', () => {
    const km = computeKM(vector1, 1);
    expect(km.n).toBe(10);
    expect(km.medianHours).toBe(5);

    const expected = [
      { t: 1, atRisk: 10, deaths: 1, s: 0.9000, se: 0.0949, lo: 0.7141, hi: 1.0000 },
      { t: 2, atRisk: 9, deaths: 2, s: 0.7000, se: 0.1449, lo: 0.4160, hi: 0.9840 },
      { t: 4, atRisk: 6, deaths: 1, s: 0.5833, se: 0.1610, lo: 0.2677, hi: 0.8989 },
      { t: 5, atRisk: 5, deaths: 1, s: 0.4667, se: 0.1658, lo: 0.1418, hi: 0.7916 },
      { t: 8, atRisk: 3, deaths: 1, s: 0.3111, se: 0.1684, lo: 0.0000, hi: 0.6411 },
    ];

    expect(km.rawCurve.length).toBe(expected.length);
    for (let i = 0; i < expected.length; i++) {
      const got = km.rawCurve[i];
      const exp = expected[i];
      expect(got.t).toBe(exp.t);
      expect(got.atRisk).toBe(exp.atRisk);
      expect(got.deaths).toBe(exp.deaths);
      expect(Math.abs(got.s - exp.s)).toBeLessThan(0.0001);
      expect(Math.abs(got.se - exp.se)).toBeLessThan(0.0001);
      expect(Math.abs(got.lo - exp.lo)).toBeLessThan(0.0001);
      expect(Math.abs(got.hi - exp.hi)).toBeLessThan(0.0001);
    }

    expect(evalKM(km.rawCurve, 0.5).s).toBe(1.0);
    expect(evalKM(km.rawCurve, 3.5).s).toBeCloseTo(0.7, 4);
  });

  it('handles edge cases from Test Vector 2', () => {
    // All censored
    const allCensored = computeKM(
      [
        { durationHours: 5, event: 0 },
        { durationHours: 10, event: 0 },
      ],
      1
    );
    expect(allCensored.medianHours).toBeNull();
    expect(evalKM(allCensored.rawCurve, 10).s).toBe(1);

    // Single death, single token
    const single = computeKM([{ durationHours: 4, event: 1 }], 30);
    expect(single.rawCurve[0].s).toBe(0);
    expect(single.rawCurve[0].lo).toBe(0);
    expect(single.rawCurve[0].hi).toBe(0);
    expect(single.curve).toEqual([]); // below display minimum 30

    // Deaths and censoring at the same time (censored token still at risk)
    const tie = computeKM(
      [
        { durationHours: 2, event: 1 },
        { durationHours: 2, event: 0 },
        { durationHours: 5, event: 0 },
      ],
      1
    );
    expect(tie.rawCurve[0].atRisk).toBe(3);
    expect(tie.rawCurve[0].s).toBeCloseTo(2 / 3, 4);

    // Empty cohort
    const empty = computeKM([], 30);
    expect(empty).toEqual({
      n: 0,
      rawCurve: [],
      curve: [],
      truncatedAt: null,
      medianHours: null,
    });
  });
});

describe('display curve downsampling', () => {
  it('caps displayed points while keeping the raw curve exact', () => {
    const obs = Array.from({ length: 1000 }, (_, i) => ({
      durationHours: i + 1,
      event: 1 as const,
    }));
    const km = computeKM(obs, 1);
    expect(km.rawCurve.length).toBe(1000);
    expect(km.curve.length).toBeLessThanOrEqual(300);
    expect(km.curve[km.curve.length - 1].t).toBe(1000);
  });
});
