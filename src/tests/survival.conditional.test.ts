import { describe, expect, it } from 'vitest';
import { computeConditionalOdds, computeKM } from '../lib/survival';

describe('conditional survival odds S(a+24)/S(a)', () => {
  it('computes S(a+24)/S(a) when supported and returns null when history is insufficient', () => {
    const obs: Array<{ durationHours: number; event: 0 | 1 }> = [];
    // 40 tokens: 10 die at t=10 (S(10)=0.75), 5 die at t=30 (S(30)=25/40=0.625), 25 survive to 48h
    for (let i = 0; i < 10; i++) obs.push({ durationHours: 10, event: 1 });
    for (let i = 0; i < 5; i++) obs.push({ durationHours: 30, event: 1 });
    for (let i = 0; i < 25; i++) obs.push({ durationHours: 48, event: 0 });

    const km = computeKM(obs, 30);
    // At a=10, a+24=34. At risk at 34 is 25 (< 30) -> null
    expect(computeConditionalOdds(obs, km, 10, 30)).toBeNull();

    // With 35 survivors to 48h (total 50): atRisk at 34 is 35 >= 30
    const obs50: Array<{ durationHours: number; event: 0 | 1 }> = [];
    for (let i = 0; i < 10; i++) obs50.push({ durationHours: 10, event: 1 });
    for (let i = 0; i < 5; i++) obs50.push({ durationHours: 30, event: 1 });
    for (let i = 0; i < 35; i++) obs50.push({ durationHours: 48, event: 0 });

    const km50 = computeKM(obs50, 30);
    // S(10) = 40/50 = 0.8; S(34) = 35/50 = 0.7 -> 0.7 / 0.8 = 0.875
    const odds = computeConditionalOdds(obs50, km50, 10, 30);
    expect(odds).toBeCloseTo(0.875, 4);
  });
});
