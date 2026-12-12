import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';

const DEFAULT_TIMEOUT_MS = 10_000;
const MAX_RETRIES = 4;
const MAX_CONCURRENT = 4;

const toNumOrNull = z.union([z.number(), z.string(), z.null(), z.undefined()]).transform((v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
});

const MegafilterPoolSchema = z.object({
  id: z.string(),
  type: z.literal('pool'),
  attributes: z.object({
    address: z.string(),
    pool_created_at: z.string().nullable().optional(),
    reserve_in_usd: toNumOrNull,
    volume_usd: z
      .object({
        h1: toNumOrNull,
        h24: toNumOrNull,
      })
      .nullable()
      .optional(),
    transactions: z
      .object({
        h1: z
          .object({
            buys: toNumOrNull,
            sells: toNumOrNull,
          })
          .nullable()
          .optional(),
      })
      .nullable()
      .optional(),
  }),
  relationships: z
    .object({
      base_token: z
        .object({
          data: z.object({ id: z.string() }).nullable().optional(),
        })
        .nullable()
        .optional(),
      dex: z
        .object({
          data: z.object({ id: z.string() }).nullable().optional(),
        })
        .nullable()
        .optional(),
    })
    .nullable()
    .optional(),
});

const IncludedItemSchema = z
  .object({
    id: z.string(),
    type: z.string(),
    attributes: z.record(z.string(), z.unknown()).optional(),
    relationships: z.record(z.string(), z.unknown()).optional(),
  })
  .passthrough();

export const MegafilterResponseSchema = z.object({
  data: z.array(MegafilterPoolSchema),
  included: z.array(IncludedItemSchema).optional(),
});

const LaunchpadDetailsSchema = z
  .object({
    graduation_percentage: toNumOrNull,
    completed: z.boolean().nullable().optional(),
    completed_at: z.string().nullable().optional(),
    migrated_destination_pool_address: z.string().nullable().optional(),
  })
  .nullable()
  .optional();

const TokenMultiItemSchema = z.object({
  id: z.string(),
  type: z.literal('token'),
  attributes: z.object({
    address: z.string(),
    symbol: z.string().nullable().optional(),
    name: z.string().nullable().optional(),
    image_url: z.string().nullable().optional(),
    total_reserve_in_usd: toNumOrNull,
    volume_usd: z
      .object({
        h24: toNumOrNull,
      })
      .nullable()
      .optional(),
    launchpad_details: LaunchpadDetailsSchema,
  }),
  relationships: z
    .object({
      top_pools: z
        .object({
          data: z.array(z.object({ id: z.string() })).optional(),
        })
        .nullable()
        .optional(),
    })
    .nullable()
    .optional(),
});

export const TokensMultiResponseSchema = z.object({
  data: z.array(TokenMultiItemSchema),
  included: z.array(IncludedItemSchema).optional(),
});

const PoolMultiItemSchema = z.object({
  id: z.string(),
  type: z.literal('pool'),
  attributes: z.object({
    address: z.string(),
    reserve_in_usd: toNumOrNull,
    volume_usd: z.object({ h24: toNumOrNull }).nullable().optional(),
    launchpad_details: LaunchpadDetailsSchema,
  }),
  relationships: z
    .object({
      dex: z.object({ data: z.object({ id: z.string() }).nullable().optional() }).nullable().optional(),
    })
    .nullable()
    .optional(),
});

export const PoolsMultiResponseSchema = z.object({
  data: z.array(PoolMultiItemSchema),
});

export const TokenInfoResponseSchema = z.object({
  data: z.object({
    id: z.string(),
    type: z.literal('token'),
    attributes: z.object({
      address: z.string(),
      name: z.string().nullable().optional(),
      symbol: z.string().nullable().optional(),
      image_url: z.string().nullable().optional(),
      coingecko_coin_id: z.string().nullable().optional(),
      gt_score: toNumOrNull,
      gt_verified: z.boolean().nullable().optional(),
      mint_authority: z.string().nullable().optional(),
      freeze_authority: z.string().nullable().optional(),
      is_honeypot: z.union([z.boolean(), z.string()]).nullable().optional(),
      holders: z
        .object({
          count: toNumOrNull,
          distribution_percentage: z
            .object({
              top_10: toNumOrNull,
            })
            .nullable()
            .optional(),
        })
        .nullable()
        .optional(),
    }),
  }),
});

export interface ParsedFreshPool {
  poolAddress: string;
  mint: string;
  symbol: string | null;
  imageUrl: string | null;
  dexId: string;
  bornSec: number;
  reserveUsd: number | null;
  vol1hUsd: number | null;
  tx1h: number | null;
}

export interface ParsedTokenMetrics {
  mint: string;
  symbol: string | null;
  imageUrl: string | null;
  reserveUsd: number | null;
  volume24hUsd: number | null;
  graduatedAtSec: number | null;
  migratedDestinationPoolAddress: string | null;
  earliestPoolCreatedAtSec: number | null;
  topPoolDexIds: string[];
  hasLaunchpadDetails: boolean;
}

export interface ParsedTokenInfo {
  mint: string;
  name: string | null;
  symbol: string | null;
  imageUrl: string | null;
  coingeckoCoinId: string | null;
  gtScore: number | null;
  gtVerified: boolean | null;
  mintAuthority: string | null;
  freezeAuthority: string | null;
  isHoneypot: boolean | string | null;
  holdersCount: number | null;
  top10Pct: number | null;
}

export interface ParsedPoolGraduation {
  poolAddress: string;
  completed: boolean;
  completedAtSec: number | null;
  reserveUsd: number | null;
  volume24hUsd: number | null;
  dexId: string | null;
}

function parseIsoSec(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? Math.floor(ms / 1000) : null;
}

export function normalizeImageUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed || trimmed === 'missing.png' || trimmed.endsWith('/missing.png')) return null;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return null;
}

export function stripNetworkPrefix(id: string | null | undefined): string {
  if (!id) return '';
  return id.replace(/^solana_/, '');
}

export function chunkArray<T>(items: T[], size: number = 50): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

class ConcurrencyLimiter {
  private active = 0;
  private queue: Array<() => void> = [];

  constructor(private readonly max: number) {}

  async run<T>(fn: () => Promise<T>): Promise<T> {
    if (this.active >= this.max) {
      await new Promise<void>((resolve) => this.queue.push(resolve));
    }
    this.active++;
    try {
      return await fn();
    } finally {
      this.active--;
      const next = this.queue.shift();
      if (next) next();
    }
  }
}

export class CoinGeckoClient {
  private readonly limiter = new ConcurrencyLimiter(MAX_CONCURRENT);
  public callCount = 0;

  constructor(
    private readonly apiKey: string,
    private readonly baseUrl: string = 'https://pro-api.coingecko.com/api/v3'
  ) {}

  private async requestJson(
    endpoint: string,
    params: Record<string, string | number | undefined> = {},
    debugTag?: string
  ): Promise<unknown> {
    if (!this.apiKey) {
      throw new Error('COINGECKO_API_KEY is not configured');
    }

    const url = new URL(`${this.baseUrl}${endpoint}`);
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined) url.searchParams.set(k, String(v));
    }

    return this.limiter.run(async () => {
      let lastErr: unknown = null;
      for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
        this.callCount++;
        try {
          const res = await fetch(url, {
            headers: {
              'x-cg-pro-api-key': this.apiKey,
              accept: 'application/json',
            },
            signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
          });

          if (res.status === 429) {
            const retryAfter = Number(res.headers.get('retry-after'));
            const waitMs =
              Number.isFinite(retryAfter) && retryAfter > 0
                ? retryAfter * 1000
                : Math.pow(2, attempt) * 1000;
            await new Promise((r) => setTimeout(r, waitMs));
            continue;
          }

          if (!res.ok) {
            const body = await res.text().catch(() => '');
            throw new Error(`CoinGecko HTTP ${res.status}: ${body.slice(0, 200)}`);
          }

          const json = await res.json();
          if (process.env.DEBUG_SAVE === '1' && debugTag) {
            const outPath = path.resolve('docs/samples', `debug-${debugTag}-${Date.now()}.json`);
            await fs.mkdir(path.dirname(outPath), { recursive: true });
            await fs.writeFile(outPath, JSON.stringify(json, null, 2));
          }
          return json;
        } catch (err) {
          lastErr = err;
          if (attempt < MAX_RETRIES - 1) {
            await new Promise((r) => setTimeout(r, Math.pow(2, attempt) * 1000));
          }
        }
      }
      throw lastErr instanceof Error ? lastErr : new Error('CoinGecko request failed');
    });
  }

  async fetchMegafilterFresh(dexId: string): Promise<ParsedFreshPool[]> {
    const raw = await this.requestJson(
      '/onchain/pools/megafilter',
      {
        networks: 'solana',
        dexes: dexId,
        pool_created_hour_max: 1,
        sort: 'pool_created_at_desc',
        include: 'base_token',
        page: 1,
      },
      `megafilter-${dexId}`
    );
    return parseMegafilterResponse(raw, dexId);
  }

  async fetchTokensMulti(mints: string[]): Promise<Map<string, ParsedTokenMetrics>> {
    const out = new Map<string, ParsedTokenMetrics>();
    for (const batch of chunkArray(mints, 50)) {
      if (batch.length === 0) continue;
      const raw = await this.requestJson(
        `/onchain/networks/solana/tokens/multi/${batch.join(',')}`,
        {
          include_inactive_source: 'true',
          include: 'top_pools',
        },
        'tokens-multi'
      );
      const parsed = parseTokensMultiResponse(raw);
      // Graduated tokens may only expose the drained launchpad pool in
      // top_pools; merge the migrated destination pool's reserve/volume.
      const destinationAddrs = [
        ...new Set(
          parsed
            .map((i) => i.migratedDestinationPoolAddress)
            .filter((a): a is string => Boolean(a))
        ),
      ];
      if (destinationAddrs.length > 0) {
        try {
          const destMap = await this.fetchPoolsMulti(destinationAddrs);
          for (const item of parsed) {
            const dest = item.migratedDestinationPoolAddress
              ? destMap.get(item.migratedDestinationPoolAddress)
              : undefined;
            if (!dest) continue;
            item.reserveUsd =
              Math.max(item.reserveUsd ?? 0, dest.reserveUsd ?? 0) ||
              (item.reserveUsd ?? dest.reserveUsd ?? null);
            item.volume24hUsd =
              Math.max(item.volume24hUsd ?? 0, dest.volume24hUsd ?? 0) ||
              (item.volume24hUsd ?? dest.volume24hUsd ?? null);
            if (dest.dexId && !item.topPoolDexIds.includes(dest.dexId)) {
              item.topPoolDexIds.push(dest.dexId);
            }
          }
        } catch {
          // Destination lookup is best-effort; token-level metrics still apply.
        }
      }
      for (const item of parsed) {
        out.set(item.mint, item);
      }
    }
    return out;
  }

  async fetchPoolsMulti(poolAddresses: string[]): Promise<Map<string, ParsedPoolGraduation>> {
    const out = new Map<string, ParsedPoolGraduation>();
    for (const batch of chunkArray(poolAddresses, 50)) {
      if (batch.length === 0) continue;
      const raw = await this.requestJson(
        `/onchain/networks/solana/pools/multi/${batch.join(',')}`,
        {},
        'pools-multi'
      );
      const parsed = parsePoolsMultiResponse(raw);
      for (const item of parsed) {
        out.set(item.poolAddress, item);
      }
    }
    return out;
  }

  async fetchTokenInfo(mint: string): Promise<ParsedTokenInfo> {
    const raw = await this.requestJson(`/onchain/networks/solana/tokens/${mint}/info`);
    const attrs = TokenInfoResponseSchema.parse(raw).data.attributes;
    return {
      mint: attrs.address,
      name: attrs.name ?? null,
      symbol: attrs.symbol ?? null,
      imageUrl: normalizeImageUrl(attrs.image_url),
      coingeckoCoinId: attrs.coingecko_coin_id ?? null,
      gtScore: attrs.gt_score,
      gtVerified: attrs.gt_verified ?? null,
      mintAuthority: attrs.mint_authority ?? null,
      freezeAuthority: attrs.freeze_authority ?? null,
      isHoneypot: attrs.is_honeypot ?? null,
      holdersCount: attrs.holders?.count ?? null,
      top10Pct: attrs.holders?.distribution_percentage?.top_10 ?? null,
    };
  }
}

export function parseMegafilterResponse(raw: unknown, fallbackDexId: string): ParsedFreshPool[] {
  const parsed = MegafilterResponseSchema.parse(raw);
  const tokenMeta = new Map<string, { symbol: string | null; imageUrl: string | null }>();

  for (const inc of parsed.included ?? []) {
    if (inc.type === 'token' && inc.attributes) {
      const sym = typeof inc.attributes.symbol === 'string' ? inc.attributes.symbol : null;
      const img =
        typeof inc.attributes.image_url === 'string'
          ? normalizeImageUrl(inc.attributes.image_url)
          : null;
      tokenMeta.set(inc.id, { symbol: sym, imageUrl: img });
    }
  }

  const out: ParsedFreshPool[] = [];
  for (const pool of parsed.data) {
    const bornSec = parseIsoSec(pool.attributes.pool_created_at);
    const baseTokenId = pool.relationships?.base_token?.data?.id;
    const mint = stripNetworkPrefix(baseTokenId);
    if (!bornSec || !mint) continue;

    const buys = pool.attributes.transactions?.h1?.buys ?? null;
    const sells = pool.attributes.transactions?.h1?.sells ?? null;
    const tx1h = buys !== null && sells !== null ? buys + sells : buys ?? sells ?? null;
    const meta = baseTokenId ? tokenMeta.get(baseTokenId) : undefined;

    out.push({
      poolAddress: pool.attributes.address,
      mint,
      symbol: meta?.symbol ?? null,
      imageUrl: meta?.imageUrl ?? null,
      dexId: pool.relationships?.dex?.data?.id ?? fallbackDexId,
      bornSec,
      reserveUsd: pool.attributes.reserve_in_usd,
      vol1hUsd: pool.attributes.volume_usd?.h1 ?? null,
      tx1h,
    });
  }
  return out;
}

export function parseTokensMultiResponse(raw: unknown): ParsedTokenMetrics[] {
  const parsed = TokensMultiResponseSchema.parse(raw);
  const includedPools = new Map<
    string,
    { reserveUsd: number | null; vol24Usd: number | null; dexId: string | null; createdAtSec: number | null }
  >();

  for (const inc of parsed.included ?? []) {
    if (inc.type === 'pool' && inc.attributes) {
      const resRaw = inc.attributes.reserve_in_usd;
      const resNum =
        resRaw !== null && resRaw !== undefined && resRaw !== '' && Number.isFinite(Number(resRaw))
          ? Number(resRaw)
          : null;
      const volObj = inc.attributes.volume_usd as Record<string, unknown> | undefined;
      const volRaw = volObj?.h24;
      const volNum =
        volRaw !== null && volRaw !== undefined && volRaw !== '' && Number.isFinite(Number(volRaw))
          ? Number(volRaw)
          : null;
      const createdAtSec =
        typeof inc.attributes.pool_created_at === 'string'
          ? parseIsoSec(inc.attributes.pool_created_at)
          : null;
      const rel = inc.relationships as Record<string, { data?: { id?: string } }> | undefined;
      const dexId = rel?.dex?.data?.id ?? null;
      includedPools.set(inc.id, { reserveUsd: resNum, vol24Usd: volNum, dexId, createdAtSec });
    }
  }

  return parsed.data.map((tok) => {
    const topPoolIds = tok.relationships?.top_pools?.data?.map((p) => p.id) ?? [];
    const topPools = topPoolIds
      .map((id) => includedPools.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));

    // Graduated tokens can report a drained launchpad pool (~$0 reserve) at
    // token level while the migrated AMM pool holds the real liquidity, and
    // top_pools[0] is not guaranteed to be the most liquid pool. Use the
    // maximum observed reserve/volume as a lower bound; the collector also
    // checks the migrated destination pool explicitly.
    const reserveCandidates = [tok.attributes.total_reserve_in_usd, ...topPools.map((p) => p.reserveUsd)]
      .filter((v): v is number => v !== null && v !== undefined);
    const volumeCandidates = [tok.attributes.volume_usd?.h24, ...topPools.map((p) => p.vol24Usd)]
      .filter((v): v is number => v !== null && v !== undefined);
    const reserveUsd = reserveCandidates.length ? Math.max(...reserveCandidates) : null;
    const volume24hUsd = volumeCandidates.length ? Math.max(...volumeCandidates) : null;

    const lp = tok.attributes.launchpad_details;
    const graduatedAtSec = lp?.completed ? parseIsoSec(lp.completed_at) : null;
    const createdTimes = topPools
      .map((p) => p.createdAtSec)
      .filter((t): t is number => t !== null);
    const earliestPoolCreatedAtSec = createdTimes.length > 0 ? Math.min(...createdTimes) : null;

    return {
      mint: tok.attributes.address,
      symbol: tok.attributes.symbol ?? null,
      imageUrl: normalizeImageUrl(tok.attributes.image_url),
      reserveUsd,
      volume24hUsd,
      graduatedAtSec,
      migratedDestinationPoolAddress: lp?.migrated_destination_pool_address ?? null,
      earliestPoolCreatedAtSec,
      topPoolDexIds: topPools.map((p) => p.dexId).filter((d): d is string => Boolean(d)),
      hasLaunchpadDetails: Boolean(lp),
    };
  });
}

export function parsePoolsMultiResponse(raw: unknown): ParsedPoolGraduation[] {
  const parsed = PoolsMultiResponseSchema.parse(raw);
  return parsed.data.map((p) => {
    const lp = p.attributes.launchpad_details;
    return {
      poolAddress: p.attributes.address,
      completed: Boolean(lp?.completed),
      completedAtSec: lp?.completed ? parseIsoSec(lp.completed_at) : null,
      reserveUsd: p.attributes.reserve_in_usd ?? null,
      volume24hUsd: p.attributes.volume_usd?.h24 ?? null,
      dexId: p.relationships?.dex?.data?.id ?? null,
    };
  });
}
