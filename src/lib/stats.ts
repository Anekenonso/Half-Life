import { ALIVE_PRESETS, PRESET_KEYS, type PresetKey } from './config';
import { classifyTokenStatus, evaluate, type StrikeState, type TokenStatus } from './alive';
import type { Registry } from './registry';
import {
  buildObservations,
  computeConditionalOdds,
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

export type SurvivorSortKey = 'newest' | 'age' | 'res' | 'vol24';

export interface SurvivorRow {
  mint: string;
  sym: string | null;
  img: string | null;
  dex: string;
  born: number;
  ageHours: number;
  res: number | null;
  vol24: number | null;
  grad: number | null;
  chk: number;
  strikes: number;
  status: Exclude<TokenStatus, 'dead'>;
}

export interface SurvivorsResponse {
  lp: string;
  preset: PresetKey;
  sort: SurvivorSortKey;
  total: number;
  limit: number;
  offset: number;
  items: SurvivorRow[];
  updatedAt: number;
}

export function computeSurvivors(
  registry: Registry,
  options: {
    lp?: string;
    preset?: PresetKey;
    sort?: SurvivorSortKey;
    limit?: number;
    offset?: number;
    query?: string;
  } = {}
): SurvivorsResponse {
  const lp = options.lp ?? 'all';
  const preset = options.preset ?? 'default';
  const sort = options.sort ?? 'newest';
  const limit = Math.min(100, Math.max(1, options.limit ?? 50));
  const offset = Math.max(0, options.offset ?? 0);

  const q = (options.query ?? '').trim().toLowerCase();
  const rows: SurvivorRow[] = [];
  for (const tok of Object.values(registry.tokens)) {
    if (lp !== 'all' && tok.dex !== lp) continue;
    if (
      q &&
      !(tok.sym ?? '').toLowerCase().includes(q) &&
      !tok.mint.toLowerCase().includes(q) &&
      !tok.dex.toLowerCase().includes(q)
    ) {
      continue;
    }
    const dState = tok.d[preset];
    if (dState.dead !== null) continue;
    rows.push({
      mint: tok.mint,
      sym: tok.sym,
      img: tok.img ?? null,
      dex: tok.dex,
      born: tok.born,
      ageHours: Math.max(0, (tok.chk - tok.born) / 3600),
      res: tok.last.res,
      vol24: tok.last.vol24,
      grad: tok.grad,
      chk: tok.chk,
      strikes: dState.k,
      status: classifyTokenStatus({
        dead: dState.dead,
        strikes: dState.k,
        checkedAfterEntry: tok.chk > tok.seen,
        meetsPreset: evaluate(
          { reserveUsd: tok.last.res, volume24hUsd: tok.last.vol24 },
          registry.cfg.alive
        )[preset],
      }) as Exclude<TokenStatus, 'dead'>,
    });
  }

  rows.sort((a, b) => {
    if (sort === 'newest') {
 if (b.born !== a.born) return b.born - a.born;
 } else if (sort === 'age') {
      if (b.ageHours !== a.ageHours) return b.ageHours - a.ageHours;
    } else if (sort === 'vol24') {
      const av = a.vol24 ?? -1;
      const bv = b.vol24 ?? -1;
      if (bv !== av) return bv - av;
    } else {
      const ar = a.res ?? -1;
      const br = b.res ?? -1;
      if (br !== ar) return br - ar;
    }
    return a.mint.localeCompare(b.mint);
  });

  return {
    lp,
    preset,
    sort,
    total: rows.length,
    limit,
    offset,
    items: rows.slice(offset, offset + limit),
    updatedAt: registry.updated,
  };
}

export interface TokenDetail {
  mint: string;
  sym: string | null;
  img: string | null;
  dex: string;
  pool: string;
  born: number;
  seen: number;
  chk: number;
  grad: number | null;
  ageHours: number;
  preset: PresetKey;
  status: TokenStatus;
  m0: {
    res: number | null;
    tx1h: number | null;
    vol1h: number | null;
  };
  last: {
    res: number | null;
    vol24: number | null;
  };
  presets: Record<PresetKey, StrikeState & { status: TokenStatus; deadAgeHours: number | null }>;
  conditional24h: {
    lp: string;
    odds: number | null;
  };
}

export function computeTokenDetail(
  registry: Registry,
  mint: string,
  preset: PresetKey = 'default'
): TokenDetail | null {
  const tok = registry.tokens[mint];
  if (!tok) return null;

  const activeState = tok.d[preset];
  const endSec = activeState.dead ?? tok.chk;
  const ageHours = Math.max(0, (endSec - tok.born) / 3600);

  const presets = {} as TokenDetail['presets'];
  for (const key of PRESET_KEYS) {
    const state = tok.d[key];
    presets[key] = {
      k: state.k,
      dead: state.dead,
      status: classifyTokenStatus({
        dead: state.dead,
        strikes: state.k,
        checkedAfterEntry: tok.chk > tok.seen,
        meetsPreset: evaluate(
          { reserveUsd: tok.last.res, volume24hUsd: tok.last.vol24 },
          registry.cfg.alive
        )[key],
      }),
      deadAgeHours: state.dead !== null ? Math.max(0, (state.dead - tok.born) / 3600) : null,
    };
  }

  let conditionalOdds: number | null = null;
  let conditionalLp = tok.dex;
  if (presets[preset].status === 'alive') {
    const dexObs = buildObservations(registry, preset, tok.dex);
    const dexKm = computeKM(dexObs, MIN_AT_RISK);
    conditionalOdds = computeConditionalOdds(dexObs, dexKm, ageHours, MIN_AT_RISK);

    if (conditionalOdds === null) {
      const allObs = buildObservations(registry, preset, 'all');
      const allKm = computeKM(allObs, MIN_AT_RISK);
      const allOdds = computeConditionalOdds(allObs, allKm, ageHours, MIN_AT_RISK);
      if (allOdds !== null) {
        conditionalOdds = allOdds;
        conditionalLp = 'all';
      }
    }
  }

  return {
    mint: tok.mint,
    sym: tok.sym,
    img: tok.img ?? null,
    dex: tok.dex,
    pool: tok.pool,
    born: tok.born,
    seen: tok.seen,
    chk: tok.chk,
    grad: tok.grad,
    ageHours,
    preset,
    status: presets[preset].status,
    m0: tok.m0,
    last: tok.last,
    presets,
    conditional24h: {
      lp: conditionalLp,
      odds: conditionalOdds,
    },
  };
}
