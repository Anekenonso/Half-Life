import fs from 'node:fs/promises';
import path from 'node:path';
import {
  ALIVE_PRESETS,
  COLLECTOR_DEFAULTS,
  type AlivePreset,
  type PresetKey,
} from './config';
import type { StrikeState } from './alive';

export interface TokenRecord {
  mint: string;
  sym: string | null;
  img?: string | null;
  dex: string;
  pool: string;
  born: number;
  seen: number;
  m0: {
    res: number | null;
    tx1h: number | null;
    vol1h: number | null;
  };
  grad: number | null;
  chk: number;
  last: {
    res: number | null;
    vol24: number | null;
  };
  d: Record<PresetKey, StrikeState>;
}

export interface Registry {
  v: 1;
  started: number;
  updated: number;
  runs: number;
  cfg: {
    alive: Record<PresetKey, AlivePreset>;
    maxFollowDays: 14;
    entryMaxAgeMin: 60;
    samplePerRunPerDex: number;
  };
  launchpads: string[];
  tokens: Record<string, TokenRecord>;
}

export interface CandidatePool {
  mint: string;
  bornSec: number;
}

/**
 * Entry rule: enter only if not already registered and age at sight <= 60 minutes.
 * No selection on liquidity, volume, or any outcome-related field.
 */
export function shouldEnter(
  pool: CandidatePool,
  nowSec: number,
  existingTokens: Record<string, TokenRecord>,
  entryMaxAgeMin: number = COLLECTOR_DEFAULTS.entryMaxAgeMin
): boolean {
  if (!pool.mint || existingTokens[pool.mint]) {
    return false;
  }
  const ageSec = nowSec - pool.bornSec;
  return ageSec >= 0 && ageSec <= entryMaxAgeMin * 60;
}

export function createEmptyRegistry(nowSec: number, launchpads: string[]): Registry {
  return {
    v: 1,
    started: nowSec,
    updated: nowSec,
    runs: 0,
    cfg: {
      alive: ALIVE_PRESETS,
      maxFollowDays: COLLECTOR_DEFAULTS.maxFollowDays,
      entryMaxAgeMin: COLLECTOR_DEFAULTS.entryMaxAgeMin,
      samplePerRunPerDex: COLLECTOR_DEFAULTS.samplePerRunPerDex,
    },
    launchpads: [...launchpads],
    tokens: {},
  };
}

export async function loadRegistryFromFile(
  filePath: string,
  launchpads: string[],
  nowSec: number = Math.floor(Date.now() / 1000)
): Promise<Registry> {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    if (!raw.trim()) {
      return createEmptyRegistry(nowSec, launchpads);
    }
    return JSON.parse(raw) as Registry;
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      return createEmptyRegistry(nowSec, launchpads);
    }
    throw err;
  }
}

export async function saveRegistryToFile(filePath: string, registry: Registry): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const sortedTokens: Record<string, TokenRecord> = {};
  for (const mint of Object.keys(registry.tokens).sort()) {
    sortedTokens[mint] = registry.tokens[mint];
  }
  const normalized: Registry = {
    ...registry,
    tokens: sortedTokens,
  };
  await fs.writeFile(filePath, JSON.stringify(normalized, null, 2) + '\n', 'utf8');
}

export interface LoadedRegistry {
  registry: Registry;
  source: 'remote' | 'seed' | 'fallback-seed';
}

const MEMORY_CACHE_TTL_MS = 300_000;
let memoryCache: { key: string; expiresAt: number; value: LoadedRegistry } | null = null;

/**
 * Load the registry for the web app (server-side).
 * Uses a 5-minute in-memory TTL cache on warm instances to avoid re-fetching or re-parsing on every request.
 * DATA_SOURCE=remote fetches REGISTRY_REMOTE_URL (revalidate 300s) and falls back to data/registry.seed.json.
 * DATA_SOURCE=local reads data/registry.seed.json.
 */
export async function loadAppRegistry(
  dataSource: 'local' | 'remote',
  remoteUrl: string,
  remoteToken: string = process.env.REGISTRY_REMOTE_TOKEN || process.env.GITHUB_TOKEN || ''
): Promise<LoadedRegistry> {
  const cacheKey = `${dataSource}:${remoteUrl}`;
  const now = Date.now();
  if (memoryCache && memoryCache.key === cacheKey && memoryCache.expiresAt > now) {
    return memoryCache.value;
  }

  const seedPath = path.resolve(process.cwd(), 'data/registry.seed.json');

  if (dataSource === 'remote' && remoteUrl) {
    try {
      const headers: Record<string, string> = {};
      if (remoteToken) {
        headers.Authorization = `Bearer ${remoteToken}`;
      }
      const res = await fetch(remoteUrl, {
        headers,
        // Registry exceeds Next.js 2MB data-cache limit; the in-memory TTL above is the cache.
        cache: 'no-store',
        signal: AbortSignal.timeout(10_000),
      });
      if (res.ok) {
        const json = (await res.json()) as Registry;
        if (
          json &&
          json.v === 1 &&
          json.tokens &&
          typeof json.tokens === 'object' &&
          typeof json.updated === 'number'
        ) {
          console.info(
            `[registry] source=remote host=${new URL(remoteUrl).hostname} updated=${new Date(json.updated * 1000).toISOString()} tokens=${Object.keys(json.tokens).length}`
          );
          const loaded: LoadedRegistry = { registry: json, source: 'remote' };
          memoryCache = { key: cacheKey, expiresAt: now + MEMORY_CACHE_TTL_MS, value: loaded };
          return loaded;
        }
      }
    } catch {
      // Fall back to seed snapshot
    }
    const raw = await fs.readFile(seedPath, 'utf8');
    const loaded: LoadedRegistry = { registry: JSON.parse(raw) as Registry, source: 'fallback-seed' };
    memoryCache = { key: cacheKey, expiresAt: now + MEMORY_CACHE_TTL_MS, value: loaded };
    return loaded;
  }

  const raw = await fs.readFile(seedPath, 'utf8');
  const loaded: LoadedRegistry = { registry: JSON.parse(raw) as Registry, source: 'seed' };
  memoryCache = { key: cacheKey, expiresAt: now + MEMORY_CACHE_TTL_MS, value: loaded };
  return loaded;
}
