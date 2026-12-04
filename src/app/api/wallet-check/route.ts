import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { CoinGeckoClient, type ParsedTokenMetrics } from '@/lib/coingecko';
import { getServerConfig } from '@/lib/config';
import { loadAppRegistry } from '@/lib/registry';
import {
  evaluateWalletHoldings,
  fetchWalletTokenHoldings,
  isValidSolanaAddress,
} from '@/lib/wallet';

const MAX_WALLET_MINTS = 200;
const CACHE_TTL_MS = 60_000;
const MAX_CACHE_ENTRIES = 200;

interface CachedWalletPayload {
  expiresAt: number;
  payload: Record<string, unknown>;
}

const walletCache = new Map<string, CachedWalletPayload>();

const BodySchema = z.object({
  address: z.string().trim().min(32).max(64),
  preset: z.enum(['strict', 'default', 'loose']).default('default'),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body', code: 'invalid_body' },
      { status: 400 }
    );
  }

  const parsed = BodySchema.safeParse(body);
  if (!parsed.success || !isValidSolanaAddress(parsed.data.address)) {
    return NextResponse.json(
      { error: 'Please enter a valid Solana wallet address', code: 'invalid_address' },
      { status: 400 }
    );
  }

  const cfg = getServerConfig();
  if (!cfg.solanaRpcUrl) {
    return NextResponse.json(
      { error: 'Solana RPC is not configured on the server', code: 'rpc_unconfigured' },
      { status: 503 }
    );
  }

  const { address, preset } = parsed.data;
  const cacheKey = `${address}:${preset}`;
  const nowMs = Date.now();
  const cached = walletCache.get(cacheKey);
  if (cached && cached.expiresAt > nowMs) {
    return NextResponse.json(cached.payload);
  }

  let holdings: Awaited<ReturnType<typeof fetchWalletTokenHoldings>>;
  let loaded: Awaited<ReturnType<typeof loadAppRegistry>>;
  try {
    [holdings, loaded] = await Promise.all([
      fetchWalletTokenHoldings(address, cfg.solanaRpcUrl),
      loadAppRegistry(cfg.dataSource, cfg.registryRemoteUrl),
    ]);
  } catch {
    return NextResponse.json(
      { error: 'Solana RPC unavailable, please try again', code: 'rpc_unavailable' },
      { status: 502 }
    );
  }

  const notes: string[] = [];
  if (holdings.length > MAX_WALLET_MINTS) {
    notes.push(`Wallet holds ${holdings.length} token mints; showing the first ${MAX_WALLET_MINTS}.`);
    holdings = holdings.slice(0, MAX_WALLET_MINTS);
  }

  const { registry, source } = loaded;
  const untrackedMints = holdings
    .map((h) => h.mint)
    .filter((mint) => !registry.tokens[mint]);

  let externalMetrics = new Map<string, ParsedTokenMetrics>();
  if (untrackedMints.length > 0 && cfg.coingeckoApiKey) {
    try {
      const cg = new CoinGeckoClient(cfg.coingeckoApiKey, cfg.coingeckoApiBase);
      externalMetrics = await cg.fetchTokensMulti(untrackedMints);
    } catch {
      notes.push('Live CoinGecko lookup failed; showing followed cohort matches only.');
    }
  } else if (untrackedMints.length > 0 && !cfg.coingeckoApiKey) {
    notes.push('CoinGecko API key not configured; showing followed cohort matches only.');
  }

  const result = evaluateWalletHoldings(holdings, registry, preset, externalMetrics);
  const payload = {
    address,
    preset,
    ...result,
    notes,
    dataSource: source,
    checkedAt: Math.floor(nowMs / 1000),
  };

  if (walletCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = walletCache.keys().next().value;
    if (oldestKey !== undefined) walletCache.delete(oldestKey);
  }
  walletCache.set(cacheKey, { expiresAt: nowMs + CACHE_TTL_MS, payload });

  return NextResponse.json(payload);
}
