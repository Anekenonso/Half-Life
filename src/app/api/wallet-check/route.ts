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

  try {
    const [holdings, loaded] = await Promise.all([
      fetchWalletTokenHoldings(address, cfg.solanaRpcUrl),
      loadAppRegistry(cfg.dataSource, cfg.registryRemoteUrl),
    ]);

    const { registry, source } = loaded;
    const untrackedMints = holdings
      .map((h) => h.mint)
      .filter((mint) => !registry.tokens[mint]);

    let externalMetrics = new Map<string, ParsedTokenMetrics>();
    if (untrackedMints.length > 0 && cfg.coingeckoApiKey) {
      try {
        const cg = new CoinGeckoClient(cfg.coingeckoApiKey, cfg.coingeckoApiBase);
        externalMetrics = await cg.fetchTokensMulti(untrackedMints.slice(0, 100));
      } catch {
        // Non-fatal: still return RPC holdings and cohort matches
      }
    }

    const result = evaluateWalletHoldings(holdings, registry, preset, externalMetrics);
    return NextResponse.json({
      address,
      preset,
      ...result,
      dataSource: source,
      checkedAt: Math.floor(Date.now() / 1000),
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to inspect wallet holdings right now', code: 'wallet_check_failed' },
      { status: 502 }
    );
  }
}
