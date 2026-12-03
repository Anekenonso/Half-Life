import { describe, expect, it } from 'vitest';
import { computeKM } from '../lib/survival';

describe('survival display truncation rule', () => {
  it('hides curve points once atRisk drops below 30', () => {
    const obs: Array<{ durationHours: number; event: 0 | 1 }> = [];
    // 32 tokens: 3 die at t=1 (atRisk=32), 1 dies at t=2 (atRisk=29 -> truncated!)
    for (let i = 0; i < 3; i++) obs.push({ durationHours: 1, event: 1 });
    obs.push({ durationHours: 2, event: 1 });
    for (let i = 0; i < 28; i++) obs.push({ durationHours: 10, event: 0 });

    const km = computeKM(obs, 30);
    expect(km.curve.length).toBe(1);
    expect(km.curve[0].t).toBe(1);
    expect(km.curve[0].atRisk).toBe(32);
    expect(km.truncatedAt).toBe(2);
  });
});
