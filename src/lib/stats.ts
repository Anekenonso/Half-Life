import { ALIVE_PRESETS, type PresetKey } from './config';
import type { Registry } from './registry';
import {
  buildObservations,
  computeKM,
  computeWindowStat,
  MIN_AT_RISK,
  type KMPoint,
  type WindowStat,
} from './survival';

export interface StatsResponse {
  lp: string;
  preset: PresetKey;
  n: number;
  followedSince: number;
  updatedAt: number;
  samplePerRunPerDex: number;
  launchpads: string[];
  curve: KMPoint[];
  headline: {
    s24: WindowStat | null;
    s72: WindowStat | null;
    s7d: WindowStat | null;
  };
  medianHours: number | null;
  gradPct: number;
  truncatedAt: number | null;
  definitions: typeof ALIVE_PRESETS;
}

export interface CompareRow {
  lp: string;
  n: number;
  s24: WindowStat | null;
  s72: WindowStat | null;
  s7d: WindowStat | null;
  medianHours: number | null;
  gradPct: number;
}

export function computeStats(
  registry: Registry,
  lp: string = 'all',
  preset: PresetKey = 'default'
): StatsResponse {
  const obs = buildObservations(registry, preset, lp);
  const km = computeKM(obs, MIN_AT_RISK);

  const matchingTokens = Object.values(registry.tokens).filter(
    (t) => lp === 'all' || t.dex === lp
  );
  const gradCount = matchingTokens.filter((t) => t.grad !== null).length;
  const gradPct = matchingTokens.length > 0 ? (gradCount / matchingTokens.length) * 100 : 0;

  return {
    lp,
    preset,
    n: km.n,
    followedSince: registry.started,
    updatedAt: registry.updated,
    samplePerRunPerDex: registry.cfg.samplePerRunPerDex,
    launchpads: registry.launchpads,
    curve: km.curve,
    headline: {
      s24: computeWindowStat(obs, km, 24, MIN_AT_RISK),
      s72: computeWindowStat(obs, km, 72, MIN_AT_RISK),
      s7d: computeWindowStat(obs, km, 168, MIN_AT_RISK),
    },
    medianHours: km.medianHours,
    gradPct,
    truncatedAt: km.truncatedAt,
    definitions: registry.cfg.alive,
  };
}

export function computeCompare(registry: Registry, preset: PresetKey = 'default'): CompareRow[] {
  return registry.launchpads.map((lp) => {
    const s = computeStats(registry, lp, preset);
    return {
      lp,
      n: s.n,
      s24: s.headline.s24,
      s72: s.headline.s72,
      s7d: s.headline.s7d,
      medianHours: s.medianHours,
      gradPct: s.gradPct,
    };
  });
}
