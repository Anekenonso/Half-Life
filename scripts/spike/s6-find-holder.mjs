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
  return res.json();
}

async function rpcCall(method, params) {
  const res = await fetch(RPC_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  return res.json();
}

const grad = JSON.parse(await fs.readFile(path.join(SAMPLES_DIR, 's4-graduated-tokens.json'), 'utf8'));
const mint = grad.data?.[0]?.attributes?.address;
console.log('Checking largest holders of mint:', mint);

const largest = await rpcCall('getTokenLargestAccounts', [mint]);
const tokenAccounts = (largest.result?.value || []).slice(1, 6).map((x) => x.address);

const SPL_TOKEN = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const TOKEN_2022 = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
const lpIds = new Set(['pump-fun', 'meteora-dbc', 'letsbonk-fun', 'raydium-launchlab', 'stonkfun', 'pumpswap']);

for (const ta of tokenAccounts) {
  const info = await rpcCall('getAccountInfo', [ta, { encoding: 'jsonParsed' }]);
  const owner = info?.result?.value?.data?.parsed?.info?.owner;
  if (!owner) continue;
  const [splRes, t22Res] = await Promise.all([
    rpcCall('getTokenAccountsByOwner', [owner, { programId: SPL_TOKEN }, { encoding: 'jsonParsed' }]),
    rpcCall('getTokenAccountsByOwner', [owner, { programId: TOKEN_2022 }, { encoding: 'jsonParsed' }]),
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
  console.log(`  candidate owner=${owner} spl=${spl.length} t22=${t22.length} unique=${mints.length}`);
  if (mints.length >= 2) {
    const batch = mints.slice(0, 50);
    const mapped = await cgFetch(`/onchain/networks/solana/tokens/multi/${batch.join(',')}`, {
      include_inactive_source: 'true',
      include: 'top_pools',
    });
    const incPools = new Map((mapped?.included || []).filter((i) => i.type === 'pool').map((i) => [i.id, i]));
    let lpCount = 0;
    for (const tok of mapped?.data || []) {
      const pids = tok.relationships?.top_pools?.data?.map((p) => p.id) || [];
      const hasLp = pids.some((pid) => lpIds.has(incPools.get(pid)?.relationships?.dex?.data?.id)) || Boolean(tok.attributes?.launchpad_details);
      if (hasLp) lpCount++;
    }
    console.log(`owner=${owner} spl=${spl.length} t22=${t22.length} unique=${mints.length} cgFound=${mapped?.data?.length ?? 0} lpTokens=${lpCount}`);
    if (lpCount >= 2) {
      await fs.writeFile(path.join(SAMPLES_DIR, 's6-rpc-spl.json'), JSON.stringify(splRes, null, 2));
      await fs.writeFile(path.join(SAMPLES_DIR, 's6-rpc-t22.json'), JSON.stringify(t22Res, null, 2));
      await fs.writeFile(path.join(SAMPLES_DIR, 's6-wallet-tokens-multi.json'), JSON.stringify(mapped, null, 2));
      console.log('SAVED S6 samples for candidate DEMO_WALLET:', owner);
      break;
    }
  }
}
