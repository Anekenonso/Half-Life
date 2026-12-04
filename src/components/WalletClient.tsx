'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import type { PresetKey } from '@/lib/config';
import { formatAgeHours, formatUsd, truncateMint } from '@/lib/format';
import type { WalletCheckSummary, WalletTokenResult } from '@/lib/wallet';
import { StatCard } from './StatCard';
import { TokenAvatar } from './TokenAvatar';
import { TokenDrawer } from './TokenDrawer';

interface WalletClientProps {
  demoWallet: string | null;
  rpcConfigured: boolean;
}

interface WalletApiResponse {
  address: string;
  preset: PresetKey;
  summary: WalletCheckSummary;
  items: WalletTokenResult[];
  notes?: string[];
  dataSource: 'remote' | 'seed' | 'fallback-seed';
  checkedAt: number;
}

type WalletSortKey = 'odds' | 'res' | 'vol24' | 'status';

const SORT_OPTIONS: Array<{ key: WalletSortKey; label: string }> = [
  { key: 'odds', label: '24h Odds' },
  { key: 'res', label: 'Reserve' },
  { key: 'vol24', label: '24h Vol' },
  { key: 'status', label: 'Status' },
];

const STATUS_RANK: Record<WalletTokenResult['status'], number> = {
  alive: 0,
  dead: 1,
  unknown: 2,
};

const PRESET_LABELS: Record<PresetKey, string> = {
  strict: 'Strict',
  default: 'Default',
  loose: 'Loose',
};

function formatBalance(amount: number): string {
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(2)}M`;
  if (amount >= 1_000) return `${(amount / 1_000).toFixed(1)}K`;
  if (amount >= 1) return amount.toFixed(2);
  return amount.toPrecision(3);
}

export function WalletClient({ demoWallet, rpcConfigured }: WalletClientProps) {
  const { publicKey } = useWallet();
  const [addressInput, setAddressInput] = useState('');
  const [preset, setPreset] = useState<PresetKey>('default');
  const [result, setResult] = useState<WalletApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedMint, setSelectedMint] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<WalletSortKey>('odds');
  const [showOtherTokens, setShowOtherTokens] = useState(false);
  const lastAutoCheckedRef = useRef<string | null>(null);

  const runCheck = useCallback(async (targetAddress: string, targetPreset: PresetKey) => {
    const trimmed = targetAddress.trim();
    if (!trimmed) {
      setError('Enter a Solana wallet address or connect a wallet.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/wallet-check', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ address: trimmed, preset: targetPreset }),
      });
      const json = (await res.json()) as WalletApiResponse & { error?: string };
      if (!res.ok) {
        throw new Error(json.error || 'Could not inspect wallet');
      }
      setResult(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to check wallet right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Auto-populate and check when a user connects a browser wallet
  useEffect(() => {
    if (!publicKey) {
      lastAutoCheckedRef.current = null;
      return;
    }
    const base58 = publicKey.toBase58();
    if (lastAutoCheckedRef.current === base58) return;
    lastAutoCheckedRef.current = base58;
    setAddressInput(base58);
    void runCheck(base58, preset);
  }, [publicKey, preset, runCheck]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runCheck(addressInput, preset);
  }

  function handlePresetChange(nextPreset: PresetKey) {
    setPreset(nextPreset);
    const activeAddress = result?.address ?? addressInput.trim();
    if (activeAddress) {
      void runCheck(activeAddress, nextPreset);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-400">
            Read-only public key lookup
          </p>
          <h1 className="text-xl font-semibold text-zinc-100 sm:text-2xl">
            Wallet Survival Check
          </h1>
          <p className="text-xs text-zinc-400">
            Inspect held SPL and Token-2022 tokens against the followed-from-birth survival cohort. Half-Life never requests signatures or transactions.
          </p>
        </div>
        <div className="shrink-0">
          <WalletMultiButton />
        </div>
      </section>

      {!rpcConfigured && (
        <div
          role="status"
          className="rounded-lg border border-amber-800/60 bg-amber-950/40 px-4 py-2.5 text-xs text-amber-200"
        >
          Server Solana RPC (`SOLANA_RPC_URL`) is not configured yet. Set it in `.env` to enable live wallet checks.
        </div>
      )}

      {/* Search + Preset Controls */}
      <section className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="wallet-address-input">
            Solana wallet address
          </label>
          <input
            id="wallet-address-input"
            type="text"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            placeholder="Paste a Solana wallet address (base58)…"
            className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={loading || !rpcConfigured}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              {loading ? 'Checking…' : 'Check Wallet'}
            </button>
            {demoWallet && (
              <button
                type="button"
                disabled={loading || !rpcConfigured}
                onClick={() => {
                  setAddressInput(demoWallet);
                  void runCheck(demoWallet, preset);
                }}
                className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 hover:border-zinc-500 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                Demo Wallet
              </button>
            )}
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Alive definition preset">
          <span className="mr-1 text-xs font-medium text-zinc-400">Alive rule:</span>
          {(['strict', 'default', 'loose'] as PresetKey[]).map((key) => {
            const active = preset === key;
            return (
              <button
                key={key}
                type="button"
                disabled={loading}
                onClick={() => handlePresetChange(key)}
                aria-pressed={active}
                className={`rounded-lg px-3 py-1 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  active
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'border border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500'
                }`}
              >
                {PRESET_LABELS[key]}
              </button>
            );
          })}
        </div>
      </section>

      {error && (
        <div role="alert" className="rounded-lg border border-red-800/60 bg-red-950/40 px-4 py-2.5 text-xs text-red-200">
          {error}
        </div>
      )}

      {result && (
        <>
          {result.notes && result.notes.length > 0 && (
            <div
              role="status"
              className="rounded-lg border border-amber-800/60 bg-amber-950/40 px-4 py-2 text-xs text-amber-200"
            >
              {result.notes.join(' ')}
            </div>
          )}

          {/* Summary */}
          <section aria-label="Wallet summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              label="Held Tokens"
              value={String(result.summary.totalHeld)}
              subtext="Non-zero SPL + Token-2022"
            />
            <StatCard
              label="Launchpad Matches"
              value={String(result.summary.launchpadCount)}
              subtext={`${result.summary.cohortCount} in followed cohort`}
            />
            <StatCard
              label="Alive"
              value={String(result.summary.aliveCount)}
              subtext={`Under ${result.preset} rule`}
            />
            <StatCard
              label="Dead / Inactive"
              value={String(result.summary.deadCount)}
              subtext={`${result.summary.unknownCount} unpriced`}
            />
          </section>

          {/* Holdings Table */}
          <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-zinc-100">
                  Launchpad Holdings ({result.items.filter((i) => i.isLaunchpadToken).length})
                </h2>
                <p className="text-xs text-zinc-400">
                  Launchpad tokens include conditional 24h survival odds when &ge; 30 cohort tokens are at risk at that age.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1" role="group" aria-label="Sort wallet tokens by">
                  <span className="mr-1 text-xs text-zinc-400">Sort:</span>
                  {SORT_OPTIONS.map((opt) => {
                    const active = sortBy === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setSortBy(opt.key)}
                        aria-pressed={active}
                        className={`rounded-lg px-2 py-1 text-[11px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                          active
                            ? 'bg-emerald-600 text-white'
                            : 'border border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <span className="font-mono text-[11px] text-zinc-400">
                  {truncateMint(result.address)}
                </span>
              </div>
            </div>

            {(() => {
              const launchpadItems = result.items
                .filter((i) => i.isLaunchpadToken)
                .sort((a, b) => {
                  if (sortBy === 'odds') {
                    const ao = a.conditional24hOdds ?? -1;
                    const bo = b.conditional24hOdds ?? -1;
                    if (bo !== ao) return bo - ao;
                  } else if (sortBy === 'vol24') {
                    const av = a.vol24 ?? -1;
                    const bv = b.vol24 ?? -1;
                    if (bv !== av) return bv - av;
                  } else if (sortBy === 'status') {
                    const diff = STATUS_RANK[a.status] - STATUS_RANK[b.status];
                    if (diff !== 0) return diff;
                  }
                  const ar = a.res ?? -1;
                  const br = b.res ?? -1;
                  if (br !== ar) return br - ar;
                  return a.mint.localeCompare(b.mint);
                });

              if (launchpadItems.length === 0) {
                return (
                  <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 px-4 py-8 text-center text-xs text-zinc-400">
                    No launchpad tokens found in this wallet.
                  </div>
                );
              }

              return (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-zinc-800 text-[11px] uppercase tracking-wider text-zinc-400">
                        <th scope="col" className="py-2 pr-3 font-medium">Token</th>
                        <th scope="col" className="px-3 py-2 font-medium text-right">Balance</th>
                        <th scope="col" className="px-3 py-2 font-medium">Source / DEX</th>
                        <th scope="col" className="px-3 py-2 font-medium">Status</th>
                        <th scope="col" className="px-3 py-2 font-medium text-right">Reserve</th>
                        <th scope="col" className="px-3 py-2 font-medium text-right">24h Vol</th>
                        <th scope="col" className="py-2 pl-3 font-medium text-right">24h Survival Odds</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/70">
                      {launchpadItems.map((item) => (
                        <tr
                          key={item.mint}
                          className={item.inCohort ? 'cursor-pointer hover:bg-zinc-900/80' : 'hover:bg-zinc-900/40'}
                          onClick={() => {
                            if (item.inCohort) setSelectedMint(item.mint);
                          }}
                        >
                          <td className="py-2.5 pr-3">
                            {item.inCohort ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedMint(item.mint);
                                }}
                                className="flex items-center gap-2 text-left focus:outline-none focus-visible:underline"
                              >
                                <TokenAvatar src={item.img} symbol={item.sym} size="sm" />
                                <span className="font-medium text-zinc-100">
                                  {item.sym ?? 'Unknown'}
                                </span>
                                <span className="font-mono text-[11px] text-zinc-400">
                                  {truncateMint(item.mint)}
                                </span>
                                <span className="rounded bg-emerald-950/70 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                                  Cohort
                                </span>
                              </button>
                            ) : (
                              <div className="flex items-center gap-2">
                                <TokenAvatar src={item.img} symbol={item.sym} size="sm" />
                                <span className="font-medium text-zinc-100">
                                  {item.sym ?? 'Unknown'}
                                </span>
                                <span className="font-mono text-[11px] text-zinc-400">
                                  {truncateMint(item.mint)}
                                </span>
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-zinc-200">
                            {formatBalance(item.uiAmount)}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-zinc-300">
                            {item.dex ?? (item.program === 'token-2022' ? 'Token-2022' : 'SPL')}
                            {item.ageHours !== null && (
                              <span className="ml-1.5 text-[11px] text-zinc-500">
                                ({formatAgeHours(item.ageHours)})
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                item.status === 'alive'
                                  ? 'bg-emerald-950/70 text-emerald-300'
                                  : item.status === 'dead'
                                    ? 'bg-red-950/70 text-red-300'
                                    : 'bg-zinc-800 text-zinc-400'
                              }`}
                            >
                              {item.status === 'alive'
                                ? 'Alive'
                                : item.status === 'dead'
                                  ? 'Dead'
                                  : 'Unknown'}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-zinc-200">
                            {formatUsd(item.res)}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-zinc-200">
                            {formatUsd(item.vol24)}
                          </td>
                          <td className="py-2.5 pl-3 text-right font-mono">
                            {item.conditional24hOdds !== null ? (
                              <span className="text-emerald-400">
                                {(item.conditional24hOdds * 100).toFixed(1)}%
                              </span>
                            ) : item.inCohort && item.status === 'alive' ? (
                              <span className="text-xs text-zinc-500">Maturing</span>
                            ) : (
                              <span className="text-zinc-600">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </section>

          {/* Other (Non-Launchpad) Tokens */}
          {(() => {
            const otherItems = result.items.filter((i) => !i.isLaunchpadToken);
            if (otherItems.length === 0) return null;
            return (
              <section className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
                <button
                  type="button"
                  onClick={() => setShowOtherTokens((prev) => !prev)}
                  aria-expanded={showOtherTokens}
                  className="flex w-full items-center justify-between text-left text-xs font-medium text-zinc-300 hover:text-zinc-100 focus:outline-none focus-visible:underline"
                >
                  <span>Other tokens ({otherItems.length}) — not launchpad-matched</span>
                  <span className="font-mono text-zinc-400">{showOtherTokens ? 'Hide' : 'Show'}</span>
                </button>
                {showOtherTokens && (
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-zinc-800 text-[11px] uppercase tracking-wider text-zinc-400">
                          <th scope="col" className="py-2 pr-3 font-medium">Token</th>
                          <th scope="col" className="px-3 py-2 font-medium text-right">Balance</th>
                          <th scope="col" className="px-3 py-2 font-medium">Program</th>
                          <th scope="col" className="py-2 pl-3 font-medium text-right">Reserve</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/70">
                        {otherItems.map((item) => (
                          <tr key={item.mint}>
                            <td className="py-2 pr-3">
                              <div className="flex items-center gap-2">
                                <TokenAvatar src={item.img} symbol={item.sym} size="sm" />
                                <span className="font-medium text-zinc-200">
                                  {item.sym ?? 'Unknown'}
                                </span>
                                <span className="font-mono text-[11px] text-zinc-400">
                                  {truncateMint(item.mint)}
                                </span>
                              </div>
                            </td>
                            <td className="px-3 py-2 text-right font-mono text-zinc-300">
                              {formatBalance(item.uiAmount)}
                            </td>
                            <td className="px-3 py-2 font-mono text-zinc-400">
                              {item.program === 'token-2022' ? 'Token-2022' : 'SPL'}
                            </td>
                            <td className="py-2 pl-3 text-right font-mono text-zinc-300">
                              {formatUsd(item.res)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })()}
        </>
      )}

      <TokenDrawer
        mint={selectedMint}
        preset={preset}
        onClose={() => setSelectedMint(null)}
      />
    </div>
  );
}
