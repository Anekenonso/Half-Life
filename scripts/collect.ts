import path from 'node:path';
import { getServerConfig, PRESET_KEYS } from '../src/lib/config';
import { CoinGeckoClient } from '../src/lib/coingecko';
import { applyCheck, evaluate } from '../src/lib/alive';
import {
  loadRegistryFromFile,
  saveRegistryToFile,
  shouldEnter,
  type TokenRecord,
} from '../src/lib/registry';

const REGISTRY_PATH = path.resolve(process.env.REGISTRY_PATH || 'data/registry.json');

async function main() {
  const cfg = getServerConfig();
  if (!cfg.coingeckoApiKey) {
    console.error('FATAL: COINGECKO_API_KEY is required');
    process.exit(1);
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const registry = await loadRegistryFromFile(REGISTRY_PATH, cfg.launchpadDexIds, nowSec);
  const client = new CoinGeckoClient(cfg.coingeckoApiKey, cfg.coingeckoApiBase);

  let totalCalls = 0;
  let failedCalls = 0;
  let newTokens = 0;

  // 1. Sample fresh launches per launchpad DEX
  for (const dexId of cfg.launchpadDexIds) {
    totalCalls++;
    try {
      const pools = await client.fetchMegafilterFresh(dexId);
      let addedForDex = 0;
      for (const pool of pools) {
        if (addedForDex >= registry.cfg.samplePerRunPerDex) break;
        if (shouldEnter({ mint: pool.mint, bornSec: pool.bornSec }, nowSec, registry.tokens, registry.cfg.entryMaxAgeMin)) {
          const rec: TokenRecord = {
            mint: pool.mint,
            sym: pool.symbol,
            img: pool.imageUrl,
            dex: dexId,
            pool: pool.poolAddress,
            born: pool.bornSec,
            seen: nowSec,
            m0: {
              res: pool.reserveUsd,
              tx1h: pool.tx1h,
              vol1h: pool.vol1hUsd,
            },
            grad: null,
            chk: nowSec,
            last: {
              res: pool.reserveUsd,
              vol24: pool.vol1hUsd,
            },
            d: {
              strict: { k: 0, dead: null },
              default: { k: 0, dead: null },
              loose: { k: 0, dead: null },
            },
          };
          registry.tokens[pool.mint] = rec;
          addedForDex++;
          newTokens++;
        }
      }
    } catch (err) {
      failedCalls++;
      console.error(`WARN: megafilter failed for dex=${dexId}:`, (err as Error).message);
    }
  }

  // 2. Re-check followed tokens (alive under at least one preset and younger than maxFollowDays)
  const maxAgeSec = registry.cfg.maxFollowDays * 86_400;
  const toCheck = Object.values(registry.tokens).filter((tok) => {
    const age = nowSec - tok.born;
    if (age > maxAgeSec) return false;
    // Skip tokens just entered this run
    if (tok.seen === nowSec) return false;
    return PRESET_KEYS.some((p) => tok.d[p].dead === null);
  });

  const newlyDeadCounts: Record<string, number> = { strict: 0, default: 0, loose: 0 };
  let checkedCount = 0;
  let missingCount = 0;

  if (toCheck.length > 0) {
    const mints = toCheck.map((t) => t.mint);
    let metricsMap = new Map<string, Awaited<ReturnType<CoinGeckoClient['fetchTokensMulti']>> extends Map<string, infer V> ? V : never>();
    try {
      totalCalls += Math.ceil(mints.length / 50);
      metricsMap = await client.fetchTokensMulti(mints);
    } catch (err) {
      failedCalls += Math.ceil(mints.length / 50);
      console.error('WARN: tokens/multi batch failed:', (err as Error).message);
    }

    for (const tok of toCheck) {
      const m = metricsMap.get(tok.mint);
      if (!m) {
        missingCount++;
        continue;
      }
      checkedCount++;
      if (!tok.sym && m.symbol) tok.sym = m.symbol;
      if (!tok.img && m.imageUrl) tok.img = m.imageUrl;
      if (tok.grad === null && m.graduatedAtSec !== null) {
        tok.grad = m.graduatedAtSec;
      }
      const ev = evaluate({ reserveUsd: m.reserveUsd, volume24hUsd: m.volume24hUsd }, registry.cfg.alive);
      const nextD = applyCheck(tok.d, ev, nowSec);
      for (const p of PRESET_KEYS) {
        if (tok.d[p].dead === null && nextD[p].dead !== null) {
          newlyDeadCounts[p]++;
        }
      }
      tok.d = nextD;
      tok.chk = nowSec;
      tok.last = { res: m.reserveUsd, vol24: m.volume24hUsd };
    }
  }

  // 3. Graduation check for tokens with grad === null (still within maxFollowDays)
  const ungraduated = Object.values(registry.tokens).filter(
    (tok) => tok.grad === null && nowSec - tok.born <= maxAgeSec
  );
  if (ungraduated.length > 0) {
    const poolAddrs = ungraduated.map((t) => t.pool);
    try {
      totalCalls += Math.ceil(poolAddrs.length / 50);
      const gradMap = await client.fetchPoolsMulti(poolAddrs);
      for (const tok of ungraduated) {
        const g = gradMap.get(tok.pool);
        if (g?.completed) {
          tok.grad = g.completedAtSec ?? nowSec;
        }
      }
    } catch (err) {
      failedCalls += Math.ceil(poolAddrs.length / 50);
      console.error('WARN: pools/multi graduation check failed:', (err as Error).message);
    }
  }

  if (totalCalls > 0 && failedCalls / totalCalls > 0.2) {
    console.error(`FATAL: ${failedCalls}/${totalCalls} API calls failed (>20%)`);
    process.exit(1);
  }

  registry.updated = nowSec;
  registry.runs += 1;
  registry.launchpads = [...cfg.launchpadDexIds];

  await saveRegistryToFile(REGISTRY_PATH, registry);

  console.log(
    JSON.stringify({
      run: registry.runs,
      totalTokens: Object.keys(registry.tokens).length,
      newTokens,
      checkedCount,
      missingCount,
      newlyDead: newlyDeadCounts,
      apiCalls: client.callCount,
    })
  );
}

main().catch((err) => {
  console.error('FATAL:', (err as Error).message);
  process.exit(1);
});
