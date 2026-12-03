import type { PresetKey } from './config';
import type { StatsResponse } from './stats';
import type { WindowStat } from './survival';

export type ShareWindow = '24h' | '72h' | '7d';

const VALID_WINDOWS = new Set<ShareWindow>(['24h', '72h', '7d']);
const VALID_PRESETS = new Set<PresetKey>(['strict', 'default', 'loose']);

export function parseShareWindow(raw: string): ShareWindow | null {
  const w = raw.toLowerCase() as ShareWindow;
  return VALID_WINDOWS.has(w) ? w : null;
}

export function parseSharePreset(raw?: string | string[]): PresetKey {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (val && VALID_PRESETS.has(val as PresetKey)) {
    return val as PresetKey;
  }
  return 'default';
}

export function isValidLaunchpad(lp: string, launchpads: string[]): boolean {
  return lp === 'all' || launchpads.includes(lp);
}

export function getWindowStat(stats: StatsResponse, win: ShareWindow): WindowStat | null {
  if (win === '24h') return stats.headline.s24;
  if (win === '72h') return stats.headline.s72;
  return stats.headline.s7d;
}

export function formatLaunchpadLabel(lp: string): string {
  return lp === 'all' ? 'All Solana Launchpads' : lp;
}
