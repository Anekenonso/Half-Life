import fs from 'node:fs/promises';
import path from 'node:path';

const BASE = process.env.COINGECKO_API_BASE || 'https://pro-api.coingecko.com/api/v3';
const KEY = process.env.COINGECKO_API_KEY;
const RPC_URL = process.env.SOLANA_RPC_URL;

const SAMPLES_DIR = path.resolve('docs/samples');

async function cgFetch(endpoint, params = {}) {
  const url = new URL(`${BASE}${endpoint}`);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
  }
  const res = await fetch(url, {
    headers: { 'x-cg-pro-api-key': KEY, accept: 'application/json' },
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, ok: res.ok, json, text: res.ok ? null : text.slice(0, 400) };
}

async function rpcCall(method, params) {
  const res = await fetch(RPC_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  return res.json();
}

// =========================================================
// S3: Are dead pools visible? (168h to 720h old pump-fun)
// =========================================================
console.log('=== S3: Aged pump-fun pools (168h to 720h) ===');
const agedPools = [];
for (let page = 1; page <= 12; page++) {
  const res = await cgFetch('/onchain/pools/megafilter', {
    networks: 'solana',
    dexes: 'pump-fun',
    pool_created_hour_min: 168,
    pool_created_hour_max: 720,
    sort: 'pool_created_at_desc',
    page,
  });
  if (!res.ok) {
    console.log(`S3 page=${page} status=${res.status} err=${res.text}`);
    break;
  }
  const items = res.json?.data || [];
  if (page === 1) {
    await fs.writeFile(path.join(SAMPLES_DIR, 'megafilter-aged-pump-fun.json'), JSON.stringify(res.json, null, 2));
  }
  if (items.length === 0) break;
  agedPools.push(...items);
  if (agedPools.length >= 200) break;
}

const s3n = agedPools.length;
let resUnder100 = 0;
let vol24Zero = 0;
let bothZero = 0;
for (const p of agedPools) {
  const r = Number(p.attributes?.reserve_in_usd ?? 0);
  const v = Number(p.attributes?.volume_usd?.h24 ?? 0);
  if (r < 100) resUnder100++;
  if (v === 0) vol24Zero++;
  if (r < 100 && v === 0) bothZero++;
}
console.log(`S3 n=${s3n}`);
console.log(`  reserve < $100: ${resUnder100} (${s3n ? ((resUnder100 / s3n) * 100).toFixed(1) : 0}%)`);
console.log(`  vol24 == $0:    ${vol24Zero} (${s3n ? ((vol24Zero / s3n) * 100).toFixed(1) : 0}%)`);
console.log(`  both:           ${bothZero} (${s3n ? ((bothZero / s3n) * 100).toFixed(1) : 0}%)`);
if (s3n > 0) {
  console.log(`  newest created: ${agedPools[0].attributes?.pool_created_at}`);
  console.log(`  oldest created: ${agedPools[s3n - 1].attributes?.pool_created_at}`);
}

// =========================================================
// S5: Preset calibration on S3 + 24h-old pump-fun sample
// =========================================================
console.log('\n=== S5: Preset distribution on S3 sample ===');
const presets = {
  strict: { res: 5000, vol: 1000 },
  default: { res: 1000, vol: 100 },
  loose: { res: 100, vol: 10 },
};
for (const [name, p] of Object.entries(presets)) {
  const alive = agedPools.filter(
    (x) => Number(x.attributes?.reserve_in_usd ?? 0) >= p.res && Number(x.attributes?.volume_usd?.h24 ?? 0) >= p.vol
  ).length;
  console.log(`  S3 aged preset=${name}: ${alive}/${s3n} alive (${s3n ? ((alive / s3n) * 100).toFixed(1) : 0}%)`);
}

// Also check a 24-48h aged sample for preset calibration
const dayPools = [];
for (let page = 1; page <= 5; page++) {
  const res = await cgFetch('/onchain/pools/megafilter', {
    networks: 'solana',
    dexes: 'pump-fun',
    pool_created_hour_min: 24,
    pool_created_hour_max: 48,
    sort: 'pool_created_at_desc',
    page,
  });
  if (!res.ok || !res.json?.data?.length) break;
  dayPools.push(...res.json.data);
}
console.log(`24-48h pump-fun sample n=${dayPools.length}`);
for (const [name, p] of Object.entries(presets)) {
  const alive = dayPools.filter(
    (x) => Number(x.attributes?.reserve_in_usd ?? 0) >= p.res && Number(x.attributes?.volume_usd?.h24 ?? 0) >= p.vol
  ).length;
  console.log(`  24-48h preset=${name}: ${alive}/${dayPools.length} alive (${dayPools.length ? ((alive / dayPools.length) * 100).toFixed(1) : 0}%)`);
}

// =========================================================
// S4: Token re-check & graduation tracking
// =========================================================
console.log('\n=== S4: Token re-check (tokens/multi) ===');
// Pick 25 lowest-reserve + 25 highest-reserve tokens from agedPools (or dayPools if agedPools < 50)
const poolSource = agedPools.length >= 50 ? agedPools : dayPools;
const sortedByRes = [...poolSource].sort(
  (a, b) => Number(a.attributes?.reserve_in_usd ?? 0) - Number(b.attributes?.reserve_in_usd ?? 0)
);
const s4Mints = [
  ...sortedByRes.slice(0, 25),
  ...sortedByRes.slice(-25),
].map((p) => p.relationships?.base_token?.data?.id?.replace(/^solana_/, '')).filter(Boolean);
const uniqueS4Mints = [...new Set(s4Mints)].slice(0, 50);

const tMultiInactive = await cgFetch(`/onchain/networks/solana/tokens/multi/${uniqueS4Mints.join(',')}`, {
  include_inactive_source: 'true',
  include: 'top_pools',
});
const tMultiActive = await cgFetch(`/onchain/networks/solana/tokens/multi/${uniqueS4Mints.join(',')}`, {
  include: 'top_pools',
});
await fs.writeFile(path.join(SAMPLES_DIR, 's4-tokens-multi-inactive.json'), JSON.stringify(tMultiInactive.json, null, 2));
await fs.writeFile(path.join(SAMPLES_DIR, 's4-tokens-multi-active.json'), JSON.stringify(tMultiActive.json, null, 2));

console.log(`tokens/multi sent=${uniqueS4Mints.length}:`);
console.log(`  with include_inactive_source=true: returned=${tMultiInactive.json?.data?.length ?? 0}`);
console.log(`  without include_inactive_source:   returned=${tMultiActive.json?.data?.length ?? 0}`);
if (tMultiInactive.json?.data?.length > 0) {
  const sampleLow = tMultiInactive.json.data.find((t) => Number(t.attributes?.total_reserve_in_usd ?? 999) < 100) || tMultiInactive.json.data[0];
  console.log('  sample token attributes keys:', Object.keys(sampleLow.attributes || {}));
  console.log('  sample low-reserve token:', {
    address: sampleLow.attributes?.address,
    symbol: sampleLow.attributes?.symbol,
    total_reserve_in_usd: sampleLow.attributes?.total_reserve_in_usd,
    vol_h24: sampleLow.attributes?.volume_usd?.h24,
    last_trade_timestamp: sampleLow.attributes?.last_trade_timestamp,
    launchpad_details: sampleLow.attributes?.launchpad_details,
  });
}

// S4.3 & S4.4: Graduated tokens check
console.log('\n=== S4.3/S4.4: Graduated tokens check ===');
// Query pumpswap recent pools to find graduated pump.fun tokens, or check pools/multi on agedPools
const psRes = await cgFetch('/onchain/pools/megafilter', {
  networks: 'solana',
  dexes: 'pumpswap',
  pool_created_hour_max: 72,
  sort: 'pool_created_at_desc',
  page: 1,
});
const psMints = (psRes.json?.data || [])
  .slice(0, 20)
  .map((p) => p.relationships?.base_token?.data?.id?.replace(/^solana_/, ''))
  .filter(Boolean);

if (psMints.length > 0) {
  const gradTokens = await cgFetch(`/onchain/networks/solana/tokens/multi/${psMints.join(',')}`, {
    include_inactive_source: 'true',
    include: 'top_pools',
  });
  await fs.writeFile(path.join(SAMPLES_DIR, 's4-graduated-tokens.json'), JSON.stringify(gradTokens.json, null, 2));
  const first = gradTokens.json?.data?.[0];
  console.log(`Graduated tokens returned: ${gradTokens.json?.data?.length ?? 0}/${psMints.length}`);
  if (first) {
    console.log('  sample graduated token:', {
      address: first.attributes?.address,
      symbol: first.attributes?.symbol,
      total_reserve_in_usd: first.attributes?.total_reserve_in_usd,
      vol_h24: first.attributes?.volume_usd?.h24,
      top_pools: first.relationships?.top_pools?.data?.map((p) => p.id),
    });
  }
}

// Check pools/multi on 10 pump-fun pools from S3/dayPools to see launchpad_details
const samplePoolAddrs = poolSource.slice(0, 10).map((p) => p.attributes?.address).filter(Boolean);
if (samplePoolAddrs.length > 0) {
  const pMulti = await cgFetch(`/onchain/networks/solana/pools/multi/${samplePoolAddrs.join(',')}`);
  await fs.writeFile(path.join(SAMPLES_DIR, 's4-pools-multi.json'), JSON.stringify(pMulti.json, null, 2));
  const withLp = (pMulti.json?.data || []).filter((p) => p.attributes?.launchpad_details);
  console.log(`pools/multi on 10 pump-fun pools: returned=${pMulti.json?.data?.length ?? 0}, with launchpad_details=${withLp.length}`);
  if (withLp[0]) {
    console.log('  sample launchpad_details:', withLp[0].attributes.launchpad_details);
  }
}

// =========================================================
// S6: Solana RPC wallet read + token mapping
// =========================================================
console.log('\n=== S6: Solana RPC wallet read ===');
if (!RPC_URL) {
  console.log('SOLANA_RPC_URL missing!');
} else {
  // Find a public wallet from recent trades on a fresh pump-fun pool
  const freshPump = await fs.readFile(path.join(SAMPLES_DIR, 'megafilter-fresh-pump-fun.json'), 'utf8').then(JSON.parse);
  const firstPoolAddr = freshPump.data?.[0]?.attributes?.address;
  let candidateWallet = null;
  if (firstPoolAddr) {
    const tradesRes = await cgFetch(`/onchain/networks/solana/pools/${firstPoolAddr}/trades`);
    const traders = (tradesRes.json?.data || []).map((t) => t.attributes?.tx_from_address).filter(Boolean);
    candidateWallet = traders[0] || null;
  }
  console.log('Public trader wallet candidate from recent pool trades:', candidateWallet);
  if (candidateWallet) {
    const SPL_TOKEN = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
    const TOKEN_2022 = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
    const [splRes, t22Res] = await Promise.all([
      rpcCall('getParsedTokenAccountsByOwner', [candidateWallet, { programId: SPL_TOKEN }, { encoding: 'jsonParsed' }]),
      rpcCall('getParsedTokenAccountsByOwner', [candidateWallet, { programId: TOKEN_2022 }, { encoding: 'jsonParsed' }]),
    ]);
    await fs.writeFile(path.join(SAMPLES_DIR, 's6-rpc-spl.json'), JSON.stringify(splRes, null, 2));
    await fs.writeFile(path.join(SAMPLES_DIR, 's6-rpc-t22.json'), JSON.stringify(t22Res, null, 2));

    const extractPositiveMints = (r) =>
      (r?.result?.value || [])
        .map((acc) => ({
          mint: acc?.account?.data?.parsed?.info?.mint,
          uiAmount: acc?.account?.data?.parsed?.info?.tokenAmount?.uiAmount ?? 0,
        }))
        .filter((x) => x.mint && x.uiAmount > 0);

    const splMints = extractPositiveMints(splRes);
    const t22Mints = extractPositiveMints(t22Res);
    const allMints = [...new Set([...splMints.map((m) => m.mint), ...t22Mints.map((m) => m.mint)])];
    console.log(`RPC positive-balance mints: SPL=${splMints.length}, Token-2022=${t22Mints.length}, unique=${allMints.length}`);

    if (allMints.length > 0) {
      const batch = allMints.slice(0, 50);
      const mapped = await cgFetch(`/onchain/networks/solana/tokens/multi/${batch.join(',')}`, {
        include_inactive_source: 'true',
        include: 'top_pools',
      });
      await fs.writeFile(path.join(SAMPLES_DIR, 's6-wallet-tokens-multi.json'), JSON.stringify(mapped.json, null, 2));
      const lpIds = new Set(['pump-fun', 'meteora-dbc', 'letsbonk-fun', 'raydium-launchlab', 'stonkfun']);
      const includedPools = new Map(
        (mapped.json?.included || []).filter((i) => i.type === 'pool').map((i) => [i.id, i])
      );
      let lpCount = 0;
      for (const tok of mapped.json?.data || []) {
        const topPoolIds = tok.relationships?.top_pools?.data?.map((p) => p.id) || [];
        const hasLpDex = topPoolIds.some((pid) => {
          const poolObj = includedPools.get(pid);
          const dexId = poolObj?.relationships?.dex?.data?.id;
          return dexId && lpIds.has(dexId);
        });
        const hasLpDetails = Boolean(tok.attributes?.launchpad_details);
        if (hasLpDex || hasLpDetails) lpCount++;
      }
      console.log(`Mapped via tokens/multi: ${mapped.json?.data?.length ?? 0}/${batch.length} found, ${lpCount} identified as launchpad tokens`);
    }
  }
}
