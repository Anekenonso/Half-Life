import type { PresetKey } from './config';
import type { Registry, TokenRecord } from './registry';

export interface SurvivalObservation {
  mint: string;
  durationHours: number;
  event: 0 | 1; // 1 = died, 0 = censored
}

export interface KMPoint {
  t: number; // hours
  atRisk: number;
  deaths: number;
  s: number;
  se: number;
  lo: number;
  hi: number;
}

export interface KMResult {
  n: number;
  /** Full un-truncated event-time table (used for exact math & tests). */
  rawCurve: KMPoint[];
  /** Displayed curve truncated where atRisk < minAtRisk. */
  curve: KMPoint[];
  /** First time t where atRisk < minAtRisk (0 if n < minAtRisk, null if never truncated). */
  truncatedAt: number | null;
  /** Smallest t with S(t) <= 0.5 within rawCurve, or null if not reached. */
  medianHours: number | null;
}

export interface WindowStat {
  s: number;
  lo: number;
  hi: number;
  n: number; // number at risk at window T
}

export const MIN_AT_RISK = 30;
/** Display curves are downsampled to this many points; rawCurve keeps every event for exact maths. */
export const MAX_DISPLAY_POINTS = 300;

/**
 * Build KM observations (durationHours, event) from a Registry for a given preset and launchpad.
 */
export function buildObservations(
  registry: Registry,
  preset: PresetKey,
  launchpad: string = 'all'
): SurvivalObservation[] {
  const maxFollowSec = registry.cfg.maxFollowDays * 86_400;
  const out: SurvivalObservation[] = [];

  for (const tok of Object.values(registry.tokens)) {
    if (launchpad !== 'all' && tok.dex !== launchpad) continue;
    const dState = tok.d[preset];
    if (dState.dead !== null) {
      out.push({
        mint: tok.mint,
        durationHours: Math.max(0, (dState.dead - tok.born) / 3600),
        event: 1,
      });
    } else {
      const endSec = Math.min(tok.chk, tok.born + maxFollowSec);
      out.push({
        mint: tok.mint,
        durationHours: Math.max(0, (endSec - tok.born) / 3600),
        event: 0,
      });
    }
  }

  return out;
}

/**
 * Compute Kaplan-Meier survival curve with Greenwood 95% confidence intervals
 * and at-risk display truncation.
 */
export function computeKM(
  observations: Array<{ durationHours: number; event: 0 | 1 }>,
  minAtRisk: number = MIN_AT_RISK
): KMResult {
  const n = observations.length;
  if (n === 0) {
    return { n: 0, rawCurve: [], curve: [], truncatedAt: null, medianHours: null };
  }

  // Distinct death times ascending
  const deathCounts = new Map<number, number>();
  for (const obs of observations) {
    if (obs.event === 1) {
      deathCounts.set(obs.durationHours, (deathCounts.get(obs.durationHours) ?? 0) + 1);
    }
  }
  const eventTimes = Array.from(deathCounts.keys()).sort((a, b) => a - b);

  const rawCurve: KMPoint[] = [];
  let s = 1;
  let greenwoodSum = 0;
  let medianHours: number | null = null;

  const sortedDurations = observations.map((o) => o.durationHours).sort((a, b) => a - b);
  let belowRisk = 0;
  for (const t of eventTimes) {
    // Deaths and censoring at the same time: censored tokens with duration === t are still at risk
    while (belowRisk < sortedDurations.length && sortedDurations[belowRisk] < t) belowRisk++;
    const atRisk = sortedDurations.length - belowRisk;
    const deaths = deathCounts.get(t) ?? 0;

    if (atRisk <= 0) continue;

    s = s * (1 - deaths / atRisk);
    if (atRisk > deaths) {
      greenwoodSum += deaths / (atRisk * (atRisk - deaths));
    }
    const se = s * Math.sqrt(greenwoodSum);
    const lo = Math.max(0, s - 1.96 * se);
    const hi = Math.min(1, s + 1.96 * se);

    if (medianHours === null && s <= 0.5) {
      medianHours = t;
    }

    rawCurve.push({ t, atRisk, deaths, s, se, lo, hi });
  }

  // Apply at-risk truncation rule for display
  let truncatedAt: number | null = null;
  let curve: KMPoint[];
  if (n < minAtRisk) {
    curve = [];
    truncatedAt = 0;
  } else {
    curve = [];
    for (const pt of rawCurve) {
      if (pt.atRisk < minAtRisk) {
        truncatedAt = pt.t;
        break;
      }
      curve.push(pt);
    }
  }

  if (curve.length > MAX_DISPLAY_POINTS) {
    const sampled: KMPoint[] = [];
    const step = (curve.length - 1) / (MAX_DISPLAY_POINTS - 1);
    for (let i = 0; i < MAX_DISPLAY_POINTS; i++) {
      sampled.push(curve[Math.round(i * step)]);
    }
    curve = sampled;
  }

  return { n, rawCurve, curve, truncatedAt, medianHours };
}

/**
 * Evaluate S(t) and its 95% CI at an arbitrary time t >= 0 using step-after semantics.
 * S(t) for t before the first event time is 1.0 with CI [1.0, 1.0].
 */
export function evalKM(rawCurve: KMPoint[], t: number): { s: number; lo: number; hi: number } {
  let last: KMPoint | null = null;
  for (const pt of rawCurve) {
    if (pt.t <= t) {
      last = pt;
    } else {
      break;
    }
  }
  if (!last) {
    return { s: 1, lo: 1, hi: 1 };
  }
  return { s: last.s, lo: last.lo, hi: last.hi };
}

/**
 * Compute S(T) with 95% CI if at least minAtRisk observations have duration >= T.
 */
export function computeWindowStat(
  observations: Array<{ durationHours: number; event: 0 | 1 }>,
  km: KMResult,
  windowHours: number,
  minAtRisk: number = MIN_AT_RISK
): WindowStat | null {
  const atRiskAtT = observations.filter((o) => o.durationHours >= windowHours).length;
  if (atRiskAtT < minAtRisk) return null;
  const { s, lo, hi } = evalKM(km.rawCurve, windowHours);
  return { s, lo, hi, n: atRiskAtT };
}

/**
 * Conditional odds P(alive at a + 24h | alive at a) = S(a + 24) / S(a),
 * returned only when atRisk at a + 24h >= minAtRisk and S(a) > 0.
 */
export function computeConditionalOdds(
  observations: Array<{ durationHours: number; event: 0 | 1 }>,
  km: KMResult,
  ageHours: number,
  minAtRisk: number = MIN_AT_RISK
): number | null {
  if (ageHours < 0) return null;
  const targetHours = ageHours + 24;
  const atRiskAtTarget = observations.filter((o) => o.durationHours >= targetHours).length;
  if (atRiskAtTarget < minAtRisk) return null;
  if (km.truncatedAt !== null && targetHours > km.truncatedAt) return null;

  const atAge = evalKM(km.rawCurve, ageHours);
  if (atAge.s <= 0) return null;
  const atTarget = evalKM(km.rawCurve, targetHours);
  return Math.min(1, Math.max(0, atTarget.s / atAge.s));
}

export interface TercileResult {
  label: 'low' | 'mid' | 'high';
  n: number;
  minTx1h: number;
  maxTx1h: number;
  medianSeenAgeMin: number;
  curve: KMPoint[];
  truncatedAt: number | null;
  s24: WindowStat | null;
}

export interface EarlySignalResult {
  terciles: TercileResult[];
  finding: string;
}

/**
 * Split followed cohort (seen - born <= 3600 and m0.tx1h != null) into terciles by transactions observed by first sight
 * and generate the early-signal finding only when 24h CIs of high and low do not overlap
 * and both have n at risk >= minAtRisk.
 */
export function computeEarlySignal(
  registry: Registry,
  preset: PresetKey,
  launchpad: string = 'all',
  minAtRisk: number = MIN_AT_RISK
): EarlySignalResult {
  const maxFollowSec = registry.cfg.maxFollowDays * 86_400;
  const eligible: Array<{ tok: TokenRecord; tx1h: number; obs: SurvivalObservation }> = [];

  for (const tok of Object.values(registry.tokens)) {
    if (launchpad !== 'all' && tok.dex !== launchpad) continue;
    if (tok.seen - tok.born > 3600) continue;
    if (tok.m0.tx1h === null) continue;

    const dState = tok.d[preset];
    const obs: SurvivalObservation =
      dState.dead !== null
        ? {
            mint: tok.mint,
            durationHours: Math.max(0, (dState.dead - tok.born) / 3600),
            event: 1,
          }
        : {
            mint: tok.mint,
            durationHours: Math.max(0, (Math.min(tok.chk, tok.born + maxFollowSec) - tok.born) / 3600),
            event: 0,
          };

    eligible.push({ tok, tx1h: tok.m0.tx1h, obs });
  }

  if (eligible.length < 3) {
    return {
      terciles: [],
      finding: 'No clear difference yet (cohort still maturing)',
    };
  }

  eligible.sort((a, b) => a.tx1h - b.tx1h);
  const size = Math.floor(eligible.length / 3);
  const slices: Array<{ label: 'low' | 'mid' | 'high'; items: typeof eligible }> = [
    { label: 'low', items: eligible.slice(0, size) },
    { label: 'mid', items: eligible.slice(size, size * 2) },
    { label: 'high', items: eligible.slice(size * 2) },
  ];

  const terciles: TercileResult[] = slices.map(({ label, items }) => {
    const obsList = items.map((i) => i.obs);
    const km = computeKM(obsList, minAtRisk);
    const s24 = computeWindowStat(obsList, km, 24, minAtRisk);
    const seenAges = items
      .map((i) => (i.tok.seen - i.tok.born) / 60)
      .sort((a, b) => a - b);
    return {
      label,
      n: items.length,
      minTx1h: items[0].tx1h,
      maxTx1h: items[items.length - 1].tx1h,
      medianSeenAgeMin: seenAges[Math.floor(seenAges.length / 2)] ?? 0,
      curve: km.curve,
      truncatedAt: km.truncatedAt,
      s24,
    };
  });

  const low = terciles[0];
  const mid = terciles[1];
  const high = terciles[2];
  let finding = 'No clear difference yet (cohort still maturing)';

  if (
    low.s24 &&
    mid.s24 &&
    high.s24 &&
    low.s24.n >= minAtRisk &&
    high.s24.n >= minAtRisk &&
    low.s24.s > 0 &&
    high.s24.lo > low.s24.hi &&
    high.s24.s >= mid.s24.s &&
    mid.s24.s >= low.s24.s
  ) {
    const ratio = (high.s24.s / low.s24.s).toFixed(1);
    finding = `Tokens with high activity by first sight were ${ratio} times as likely to be alive at 24h`;
  } else if (low.s24 && mid.s24 && high.s24 && !(high.s24.s >= mid.s24.s && mid.s24.s >= low.s24.s)) {
    finding = 'No clear monotonic difference yet (mid tercile is not between low and high)';
  }

  return { terciles, finding };
}
