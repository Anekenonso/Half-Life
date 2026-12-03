import fs from 'node:fs/promises';
import path from 'node:path';

const BASE = process.env.COINGECKO_API_BASE || 'https://pro-api.coingecko.com/api/v3';
const KEY = process.env.COINGECKO_API_KEY;

if (!KEY) {
  console.error('COINGECKO_API_KEY missing');
  process.exit(1);
}

const SAMPLES_DIR = path.resolve('docs/samples');
await fs.mkdir(SAMPLES_DIR, { recursive: true });

async function cgFetch(endpoint, params = {}) {
  const url = new URL(`${BASE}${endpoint}`);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
  }
  const t0 = Date.now();
  const res = await fetch(url, {
    headers: {
      'x-cg-pro-api-key': KEY,
      'accept': 'application/json',
    },
  });
  const ms = Date.now() - t0;
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // non-json
  }
  return { status: res.status, ok: res.ok, ms, json, text: res.ok ? null : text.slice(0, 400) };
}

// --- S0: Key, plan, limits ---
console.log('=== S0: GET /key ===');
const s0 = await cgFetch('/key');
console.log(`status=${s0.status} ms=${s0.ms}`);
if (!s0.ok) {
  console.error('S0 failed:', s0.text);
  process.exit(1);
}
await fs.writeFile(path.join(SAMPLES_DIR, 's0-key.json'), JSON.stringify(s0.json, null, 2));
console.log('S0 response:', s0.json);

// --- S1.3: Solana DEX list ---
console.log('\n=== S1.3: GET /onchain/networks/solana/dexes ===');
const allDexes = [];
for (let page = 1; page <= 10; page++) {
  const res = await cgFetch('/onchain/networks/solana/dexes', { page });
  if (!res.ok) {
    console.log(`dexes page=${page} status=${res.status}`);
    break;
  }
  const items = res.json?.data || [];
  if (items.length === 0) break;
  allDexes.push(...items);
  console.log(`dexes page=${page}: ${items.length} items`);
  if (items.length < 20) break;
}
await fs.writeFile(path.join(SAMPLES_DIR, 's1-solana-dexes.json'), JSON.stringify({ data: allDexes }, null, 2));
console.log(`Total Solana DEXes: ${allDexes.length}`);
const launchpadKeywords = /pump|launch|bonk|meteora|dbc|damm|bags|moon|boop|stonk|believe|jup|raydium/i;
const matchingDexes = allDexes
  .filter((d) => launchpadKeywords.test(d.id) || launchpadKeywords.test(d.attributes?.name || ''))
  .map((d) => ({ id: d.id, name: d.attributes?.name }));
console.log('Matching DEXes:', JSON.stringify(matchingDexes, null, 2));

// --- S2: Fresh-launch sampling via megafilter ---
console.log('\n=== S2: Megafilter fresh launches ===');
// Pick candidate launchpad IDs that actually exist in the dexes list
const candidateIds = ['pump-fun', 'meteora-dbc', 'letsbonk-fun', 'raydium-launchlab', 'stonkfun', 'bags']
  .filter((id) => allDexes.some((d) => d.id === id));
console.log('Testing candidate launchpad DEX IDs:', candidateIds);

const nowSec = Math.floor(Date.now() / 1000);
let savedCount = 0;

for (const dex of candidateIds) {
  const res = await cgFetch('/onchain/pools/megafilter', {
    networks: 'solana',
    dexes: dex,
    pool_created_hour_max: 1,
    sort: 'pool_created_at_desc',
    include: 'base_token,quote_token,dex',
    page: 1,
  });
  console.log(`megafilter dex=${dex} status=${res.status} ms=${res.ms} count=${res.json?.data?.length ?? 0}`);
  if (res.ok && res.json?.data?.length > 0) {
    if (savedCount < 3) {
      savedCount++;
      await fs.writeFile(
        path.join(SAMPLES_DIR, `megafilter-fresh-${dex}.json`),
        JSON.stringify(res.json, null, 2)
      );
    }
    const newest = res.json.data[0];
    const createdAt = newest.attributes?.pool_created_at;
    const ageMin = createdAt ? ((nowSec - Math.floor(Date.parse(createdAt) / 1000)) / 60).toFixed(1) : 'N/A';
    console.log(`  newest pool=${newest.attributes?.address} created=${createdAt} ageMin=${ageMin}`);
    console.log(`  base_token_rel=${newest.relationships?.base_token?.data?.id} quote_token_rel=${newest.relationships?.quote_token?.data?.id}`);
    console.log(`  reserve=${newest.attributes?.reserve_in_usd} vol_h1=${newest.attributes?.volume_usd?.h1} vol_h24=${newest.attributes?.volume_usd?.h24}`);
    console.log(`  tx_h1=${JSON.stringify(newest.attributes?.transactions?.h1)} launchpad_details=${JSON.stringify(newest.attributes?.launchpad_details)}`);
  } else if (!res.ok) {
    console.log('  error:', res.text);
  }
}

// Test page depth on pump-fun
console.log('\n=== S2: Page depth check on pump-fun (age <= 1h) ===');
for (const page of [1, 2, 5, 10, 11, 20]) {
  const res = await cgFetch('/onchain/pools/megafilter', {
    networks: 'solana',
    dexes: 'pump-fun',
    pool_created_hour_max: 1,
    sort: 'pool_created_at_desc',
    page,
  });
  console.log(`  page=${page} status=${res.status} ms=${res.ms} count=${res.json?.data?.length ?? 0}${res.ok ? '' : ' err=' + res.text}`);
}
