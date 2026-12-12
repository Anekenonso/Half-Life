import {
  ALIVE_PRESETS,
  COLLECTOR_DEFAULTS,
  PRESET_KEYS,
  type AlivePreset,
  type PresetKey,
} from './config';

export interface TokenMetrics {
  reserveUsd: number | null;
  volume24hUsd: number | null;
}

export interface StrikeState {
  k: 0 | 1;
  dead: number | null;
  /** Timestamp of first dead check when k === 1; null when k === 0 or dead. */
  firstDeadAt?: number | null;
}

export type PresetEvaluation = Record<PresetKey, boolean | null>;

/**
 * Evaluate whether a token is alive under each preset.
 * Returns null for a preset if required metrics are missing (null),
 * so missing data never counts as alive or dead by itself.
 */
export function evaluate(
  metrics: TokenMetrics,
  presets: Record<PresetKey, AlivePreset> = ALIVE_PRESETS
): PresetEvaluation {
  const result = {} as PresetEvaluation;
  for (const key of PRESET_KEYS) {
    if (metrics.reserveUsd === null || metrics.volume24hUsd === null) {
      result[key] = null;
    } else {
      const p = presets[key];
      result[key] = metrics.reserveUsd >= p.minRes && metrics.volume24hUsd >= p.minVol24;
    }
  }
  return result;
}

/**
 * Apply a single check's evaluation to a token's per-preset strike state
 * using the two-strike rule (dead only after two consecutive dead checks >= 50 min apart).
 */
export function applyCheck(
  current: Record<PresetKey, StrikeState>,
  evaluation: PresetEvaluation,
  nowSec: number,
  minGapSec: number = COLLECTOR_DEFAULTS.strikeMinGapSec
): Record<PresetKey, StrikeState> {
  const next = {} as Record<PresetKey, StrikeState>;

  for (const key of PRESET_KEYS) {
    const state = current[key];
    // Death is absorbing
    if (state.dead !== null) {
      next[key] = { k: state.k, dead: state.dead };
      continue;
    }

    const isAlive = evaluation[key];
    // Missing data does not advance or reset strikes
    if (isAlive === null) {
      next[key] = { ...state };
      continue;
    }

    if (isAlive) {
      next[key] = { k: 0, dead: null };
      continue;
    }

    // Dead check
    if (state.k === 0) {
      next[key] = { k: 1, dead: null, firstDeadAt: nowSec };
    } else {
      const firstDead = state.firstDeadAt ?? nowSec;
      if (nowSec - firstDead >= minGapSec) {
        next[key] = { k: 1, dead: firstDead };
      } else {
        // Not enough time elapsed since first dead check; keep strike 1
        next[key] = { k: 1, dead: null, firstDeadAt: firstDead };
      }
    }
  }

  return next;
}

export type TokenStatus = 'alive' | 'at-risk' | 'unchecked' | 'dead';

/**
 * Honest display status for a followed token under one preset.
 * "Alive" means the latest hourly check met the preset thresholds.
 * A token below the thresholds is at risk until the two-strike rule
 * confirms death; a token never rechecked after entry is unchecked.
 */
export function classifyTokenStatus(args: {
  dead: number | null;
  strikes: number;
  checkedAfterEntry: boolean;
  meetsPreset: boolean | null;
}): TokenStatus {
  if (args.dead !== null) return 'dead';
  if (!args.checkedAfterEntry) return 'unchecked';
  if (args.meetsPreset === true && args.strikes === 0) return 'alive';
  return 'at-risk';
}

export const TOKEN_STATUS_LABEL: Record<TokenStatus, string> = {
  alive: 'Alive',
  'at-risk': 'At risk',
  unchecked: 'Unchecked',
  dead: 'Dead',
};
