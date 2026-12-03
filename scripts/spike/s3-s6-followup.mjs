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
  const res = await fetch(url, { headers: { 'x-cg-pro-api-key': KEY, accept: 'application/json' } });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, ok: res.ok, json, text: res.ok ? null : text.slice(0, 300) };
}

async function rpcCall(method, params) {
  const res = await fetch(RPC_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  return res.json();
}

// 1. Check 336h-720h (14-30 days) on pump-fun
console.log('=== S3 followup: 336h-720h pump-fun ===');
const oldRes = await cgFetch('/onchain/pools/megafilter', {
  networks: 'solana',
  dexes: 'pump-fun',
  pool_created_hour_min: 336,
  pool_created_hour_max: 720,
  sort: 'pool_created_at_desc',
  page: 1,
});
const oldItems = oldRes.json?.data || [];
console.log(`336-720h status=${oldRes.status} count=${oldItems.length}`);
if (oldItems.length > 0) {
  const volZero = oldItems.filter((p) => Number(p.attributes?.volume_usd?.h24 ?? 0) === 0).length;
  const resLow = oldItems.filter((p) => Number(p.attributes?.reserve_in_usd ?? 0) < 100).length;
  console.log(`  vol24==0: ${volZero}/${oldItems.length}, res<100: ${resLow}/${oldItems.length}`);
  console.log(`  created range: ${oldItems[0].attributes?.pool_created_at} .. ${oldItems[oldItems.length - 1].attributes?.pool_created_at}`);
}

// 2. Inspect s4-graduated-tokens.json
console.log('\n=== S4 followup: Graduated tokens fields ===');
const grad = JSON.parse(await fs.readFile(path.join(SAMPLES_DIR, 's4-graduated-tokens.json'), 'utf8'));
const includedPools = new Map((grad.included || []).filter((i) => i.type === 'pool').map((i) => [i.id, i]));
let nullTokRes = 0;
let nonNullPoolRes = 0;
for (const tok of grad.data || []) {
  if (tok.attributes?.total_reserve_in_usd === null) nullTokRes++;
  const topPid = tok.relationships?.top_pools?.data?.[0]?.id;
  const topPool = topPid ? includedPools.get(topPid) : null;
  if (topPool?.attributes?.reserve_in_usd != null) nonNullPoolRes++;
}
console.log(`Graduated tokens n=${grad.data?.length}: total_reserve_in_usd===null: ${nullTokRes}, top_pool.reserve_in_usd!=null: ${nonNullPoolRes}`);
if (grad.data?.[0]) {
  const t = grad.data[0];
  const topPid = t.relationships?.top_pools?.data?.[0]?.id;
  const topPool = topPid ? includedPools.get(topPid) : null;
  console.log('  sample 0 token:', { sym: t.attributes?.symbol, total_res: t.attributes?.total_reserve_in_usd, vol24: t.attributes?.volume_usd?.h24 });
  console.log('  sample 0 topPool:', { id: topPid, dex: topPool?.relationships?.dex?.data?.id, res: topPool?.attributes?.reserve_in_usd, vol24: topPool?.attributes?.volume_usd?.h24 });
}

// 3. Find a public wallet holding multiple launchpad tokens (from pumpswap trades)
console.log('\n=== S6 followup: Find public wallet with launchpad tokens ===');
const psRes = await cgFetch('/onchain/pools/megafilter', {
  networks: 'solana',
  dexes: 'pumpswap',
  pool_created_hour_max: 24,
  sort: 'h24_volume_usd_desc',
  page: 1,
});
const topPsPool = psRes.json?.data?.[0]?.attributes?.address;
const tradersRes = topPsPool ? await cgFetch(`/onchain/networks/solana/pools/${topPsPool}/trades`) : null;
const traders = [...new Set((tradersRes?.json?.data || []).map((t) => t.attributes?.tx_from_address).filter(Boolean))].slice(0, 8);

const SPL_TOKEN = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const TOKEN_2022 = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
const lpIds = new Set(['pump-fun', 'meteora-dbc', 'letsbonk-fun', 'raydium-launchlab', 'stonkfun', 'pumpswap']);

for (const w of traders) {
  const [splRes, t22Res] = await Promise.all([
    rpcCall('getParsedTokenAccountsByOwner', [w, { programId: SPL_TOKEN }, { encoding: 'jsonParsed' }]),
    rpcCall('getParsedTokenAccountsByOwner', [w, { programId: TOKEN_2022 }, { encoding: 'jsonParsed' }]),
  ]);
  const extract = (r) =>
    (r?.result?.value || [])
      .map((acc) => ({
        mint: acc?.account?.data?.parsed?.info?.mint,
        uiAmount: acc?.account?.data?.parsed?.info?.tokenAmount?.uiAmount ?? 0,
      }))
      .filter((x) => x.mint && x.uiAmount > 0);
  const spl = extract(splRes);
  const t22 = extract(t22Res);
  const mints = [...new Set([...spl.map((m) => m.mint), ...t22.map((m) => m.mint)])];
  if (mints.length >= 4 && mints.length <= 80) {
    const batch = mints.slice(0, 50);
    const mapped = await cgFetch(`/onchain/networks/solana/tokens/multi/${batch.join(',')}`, {
      include_inactive_source: 'true',
      include: 'top_pools',
    });
    const incPools = new Map((mapped.json?.included || []).filter((i) => i.type === 'pool').map((i) => [i.id, i]));
    let lpCount = 0;
    for (const tok of mapped.json?.data || []) {
      const pids = tok.relationships?.top_pools?.data?.map((p) => p.id) || [];
      const hasLp = pids.some((pid) => lpIds.has(incPools.get(pid)?.relationships?.dex?.data?.id)) || Boolean(tok.attributes?.launchpad_details);
      if (hasLp) lpCount++;
    }
    console.log(`  wallet=${w} spl=${spl.length} t22=${t22.length} unique=${mints.length} cgFound=${mapped.json?.data?.length ?? 0} lpTokens=${lpCount}`);
    if (lpCount >= 3) {
      await fs.writeFile(path.join(SAMPLES_DIR, 's6-rpc-spl.json'), JSON.stringify(splRes, null, 2));
      await fs.writeFile(path.join(SAMPLES_DIR, 's6-rpc-t22.json'), JSON.stringify(t22Res, null, 2));
      await fs.writeFile(path.join(SAMPLES_DIR, 's6-wallet-tokens-multi.json'), JSON.stringify(mapped.json, null, 2));
      console.log(`  SAVED S6 samples for candidate DEMO_WALLET=${w}`);
      break;
    }
  } else {
    console.log(`  wallet=${w} unique=${mints.length} (skipped)`);
  }
}
