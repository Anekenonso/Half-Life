import { Connection, PublicKey } from '@solana/web3.js';
import { classifyTokenStatus, evaluate, type TokenStatus } from './alive';
import type { ParsedTokenMetrics } from './coingecko';
import type { PresetKey } from './config';
import type { Registry } from './registry';
import { buildObservations, computeConditionalOdds, computeKM, MIN_AT_RISK } from './survival';

export const SPL_TOKEN_PROGRAM_ID = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
export const TOKEN_2022_PROGRAM_ID = new PublicKey('TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb');

const GRADUATED_AMM_DEXES = new Set(['pumpswap', 'meteora-damm-v2']);

export interface WalletHolding {
  mint: string;
  uiAmount: number;
  program: 'spl' | 'token-2022';
}

export interface WalletTokenResult {
  mint: string;
  uiAmount: number;
  program: 'spl' | 'token-2022';
  sym: string | null;
  img: string | null;
  dex: string | null;
  inCohort: boolean;
  isLaunchpadToken: boolean;
  status: TokenStatus | 'unknown';
  ageHours: number | null;
  res: number | null;
  vol24: number | null;
  graduated: boolean;
  strikes: number | null;
  conditional24hOdds: number | null;
  conditionalCohort: string | null;
}

export interface WalletCheckSummary {
  totalHeld: number;
  cohortCount: number;
  launchpadCount: number;
  aliveCount: number;
  atRiskCount: number;
  deadCount: number;
  unknownCount: number;
}

export interface WalletCheckResult {
  items: WalletTokenResult[];
  summary: WalletCheckSummary;
}

export function isValidSolanaAddress(address: string): boolean {
  try {
    const pk = new PublicKey(address);
    return pk.toBase58() === address.trim();
  } catch {
    return false;
  }
}

function extractParsedHoldings(
  accounts: Awaited<ReturnType<Connection['getParsedTokenAccountsByOwner']>>['value'],
  program: 'spl' | 'token-2022'
): WalletHolding[] {
  const out: WalletHolding[] = [];
  for (const item of accounts) {
    const parsed = item.account.data as {
      parsed?: {
        info?: {
          mint?: string;
          tokenAmount?: { uiAmount?: number | null };
        };
      };
    };
    const info = parsed?.parsed?.info;
    const mint = info?.mint;
    const uiAmount = info?.tokenAmount?.uiAmount ?? 0;
    if (typeof mint === 'string' && mint.length > 0 && typeof uiAmount === 'number' && uiAmount > 0) {
      out.push({ mint, uiAmount, program });
    }
  }
  return out;
}

/**
 * Fetch all non-zero SPL and Token-2022 holdings for a Solana wallet via RPC.
 */
export async function fetchWalletTokenHoldings(
  address: string,
  rpcUrl: string
): Promise<WalletHolding[]> {
  const owner = new PublicKey(address);
  const connection = new Connection(rpcUrl, 'confirmed');

  const [splAccounts, t22Accounts] = await Promise.all([
    connection.getParsedTokenAccountsByOwner(owner, { programId: SPL_TOKEN_PROGRAM_ID }),
    connection.getParsedTokenAccountsByOwner(owner, { programId: TOKEN_2022_PROGRAM_ID }),
  ]);

  const byMint = new Map<string, WalletHolding>();
  const all = [
    ...extractParsedHoldings(splAccounts.value, 'spl'),
    ...extractParsedHoldings(t22Accounts.value, 'token-2022'),
  ];

  for (const h of all) {
    const existing = byMint.get(h.mint);
    if (existing) {
      existing.uiAmount += h.uiAmount;
    } else {
      byMint.set(h.mint, { ...h });
    }
  }

  return Array.from(byMint.values());
}

/**
 * Classify wallet holdings against the followed-from-birth registry and optional external CoinGecko metrics.
 */
export function evaluateWalletHoldings(
  holdings: WalletHolding[],
  registry: Registry,
  preset: PresetKey,
  externalMetrics: Map<string, ParsedTokenMetrics> = new Map(),
  nowSec: number = Math.floor(Date.now() / 1000)
): WalletCheckResult {
  const launchpadSet = new Set(registry.launchpads);

  // Lazy-computed KM caches per cohort so we don't recompute for multiple tokens on the same dex
  const kmCache = new Map<string, ReturnType<typeof computeKM>>();
  const obsCache = new Map<string, ReturnType<typeof buildObservations>>();

  const getObsAndKm = (lp: string) => {
    let obs = obsCache.get(lp);
    let km = kmCache.get(lp);
    if (!obs || !km) {
      obs = buildObservations(registry, preset, lp);
      km = computeKM(obs, MIN_AT_RISK);
      obsCache.set(lp, obs);
      kmCache.set(lp, km);
    }
    return { obs, km };
  };

  const resolveConditionalOdds = (dex: string | null, ageHours: number | null) => {
    if (ageHours === null) {
      return { conditional24hOdds: null, conditionalCohort: null };
    }
    if (dex && launchpadSet.has(dex)) {
      const dexData = getObsAndKm(dex);
      const dexOdds = computeConditionalOdds(dexData.obs, dexData.km, ageHours, MIN_AT_RISK);
      if (dexOdds !== null) {
        return { conditional24hOdds: dexOdds, conditionalCohort: dex };
      }
    }
    const allData = getObsAndKm('all');
    const allOdds = computeConditionalOdds(allData.obs, allData.km, ageHours, MIN_AT_RISK);
    if (allOdds !== null) {
      return { conditional24hOdds: allOdds, conditionalCohort: 'all' };
    }
    return { conditional24hOdds: null, conditionalCohort: null };
  };

  const items: WalletTokenResult[] = holdings.map((h) => {
    const tok = registry.tokens[h.mint];
    if (tok) {
      const dState = tok.d[preset];
      const endSec = dState.dead ?? tok.chk;
      const ageHours = Math.max(0, (endSec - tok.born) / 3600);
      const status = classifyTokenStatus({
        dead: dState.dead,
        strikes: dState.k,
        checkedAfterEntry: tok.chk > tok.seen,
        meetsPreset: evaluate(
          { reserveUsd: tok.last.res, volume24hUsd: tok.last.vol24 },
          registry.cfg.alive
        )[preset],
      });
      const { conditional24hOdds, conditionalCohort } =
        status === 'alive'
          ? resolveConditionalOdds(tok.dex, ageHours)
          : { conditional24hOdds: null, conditionalCohort: null };

      return {
        mint: h.mint,
        uiAmount: h.uiAmount,
        program: h.program,
        sym: tok.sym,
        img: tok.img ?? null,
        dex: tok.dex,
        inCohort: true,
        isLaunchpadToken: true,
        status,
        ageHours,
        res: tok.last.res,
        vol24: tok.last.vol24,
        graduated: tok.grad !== null,
        strikes: dState.k,
        conditional24hOdds,
        conditionalCohort,
      };
    }

    const ext = externalMetrics.get(h.mint);
    if (ext) {
      const evalResult = evaluate({
        reserveUsd: ext.reserveUsd,
        volume24hUsd: ext.volume24hUsd,
      })[preset];

      const matchedDex =
        ext.topPoolDexIds.find((d) => launchpadSet.has(d) || GRADUATED_AMM_DEXES.has(d)) ??
        ext.topPoolDexIds[0] ??
        null;
      const hasGraduatedAmm = ext.topPoolDexIds.some((d) => GRADUATED_AMM_DEXES.has(d));
      const isLaunchpadToken =
        ext.hasLaunchpadDetails ||
        ext.topPoolDexIds.some((d) => launchpadSet.has(d) || GRADUATED_AMM_DEXES.has(d));
      const status: TokenStatus | 'unknown' =
        evalResult === true ? 'alive' : evalResult === false ? 'at-risk' : 'unknown';
      const ageHours =
        ext.earliestPoolCreatedAtSec !== null
          ? Math.max(0, (nowSec - ext.earliestPoolCreatedAtSec) / 3600)
          : null;
      const { conditional24hOdds, conditionalCohort } =
        isLaunchpadToken && status === 'alive'
          ? resolveConditionalOdds(matchedDex, ageHours)
          : { conditional24hOdds: null, conditionalCohort: null };

      return {
        mint: h.mint,
        uiAmount: h.uiAmount,
        program: h.program,
        sym: ext.symbol,
        img: ext.imageUrl,
        dex: matchedDex,
        inCohort: false,
        isLaunchpadToken,
        status,
        ageHours,
        res: ext.reserveUsd,
        vol24: ext.volume24hUsd,
        graduated: ext.graduatedAtSec !== null || hasGraduatedAmm,
        strikes: null,
        conditional24hOdds,
        conditionalCohort,
      };
    }

    return {
      mint: h.mint,
      uiAmount: h.uiAmount,
      program: h.program,
      sym: null,
      img: null,
      dex: null,
      inCohort: false,
      isLaunchpadToken: false,
      status: 'unknown',
      ageHours: null,
      res: null,
      vol24: null,
      graduated: false,
      strikes: null,
      conditional24hOdds: null,
      conditionalCohort: null,
    };
  });

  // Sort: cohort tokens first, then launchpad tokens, then by reserve descending
  items.sort((a, b) => {
    if (a.inCohort !== b.inCohort) return a.inCohort ? -1 : 1;
    if (a.isLaunchpadToken !== b.isLaunchpadToken) return a.isLaunchpadToken ? -1 : 1;
    const ar = a.res ?? -1;
    const br = b.res ?? -1;
    if (br !== ar) return br - ar;
    return a.mint.localeCompare(b.mint);
  });

  const summary: WalletCheckSummary = {
    totalHeld: items.length,
    cohortCount: items.filter((i) => i.inCohort).length,
    launchpadCount: items.filter((i) => i.isLaunchpadToken).length,
    aliveCount: items.filter((i) => i.status === 'alive').length,
    atRiskCount: items.filter((i) => i.status === 'at-risk' || i.status === 'unchecked').length,
    deadCount: items.filter((i) => i.status === 'dead').length,
    unknownCount: items.filter((i) => i.status === 'unknown').length,
  };

  return { items, summary };
}
