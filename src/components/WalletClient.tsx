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
    <div className="hl-fade-in space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 border-b border-black/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#1f6b3a]">
            Read-only public key lookup
          </p>
          <h1 className="text-2xl font-medium tracking-tight text-[#0a0a0a] sm:text-3xl">
            Wallet Survival Check
          </h1>
          <p className="max-w-2xl text-sm text-[#525252]">
            Inspect held SPL and Token-2022 tokens against the followed-from-birth survival cohort. Half-Life never requests signatures or transactions.
          </p>
        </div>
        <div className="hl-wallet-adapter shrink-0 self-start sm:self-end">
          <WalletMultiButton />
        </div>
      </section>

      {!rpcConfigured && (
        <div
          role="status"
          className="rounded border border-amber-700/25 bg-amber-50 px-4 py-2.5 text-xs text-amber-900"
        >
          Server Solana RPC (`SOLANA_RPC_URL`) is not configured yet. Set it in `.env` to enable live wallet checks.
        </div>
      )}

      {/* Search + Preset Controls */}
      <section className="hl-card space-y-4 rounded p-4">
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
            className="flex-1 rounded border border-black/15 bg-[#f8f8f8] px-3 py-2 font-mono text-xs text-[#0a0a0a] placeholder:text-[#737373] focus:border-[#1f6b3a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6b3a]"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={loading || !rpcConfigured}
              className="hl-btn rounded-full bg-[#1f6b3a] px-5 py-2 text-xs font-medium text-white hover:bg-[#18572e] disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6b3a]"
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
                className="hl-btn rounded-full border border-black/15 bg-[#f8f8f8] px-4 py-2 text-xs font-medium text-[#0a0a0a] hover:border-black/30 hover:bg-[#eeeeee] disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6b3a]"
              >
                Demo Wallet
              </button>
            )}
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Alive definition preset">
          <span className="mr-1 text-xs font-medium text-[#525252]">Alive rule:</span>
          {(['strict', 'default', 'loose'] as PresetKey[]).map((key) => {
            const active = preset === key;
            return (
              <button
                key={key}
                type="button"
                disabled={loading}
                onClick={() => handlePresetChange(key)}
                aria-pressed={active}
                className={`hl-btn rounded-full px-3.5 py-1 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6b3a] ${
                  active
                    ? 'bg-[#0a0a0a] text-white'
                    : 'border border-black/15 bg-[#f8f8f8] text-[#0a0a0a] hover:border-black/30 hover:bg-[#eeeeee]'
                }`}
              >
                {PRESET_LABELS[key]}
              </button>
            );
          })}
        </div>
      </section>

      {error && (
        <div role="alert" className="rounded border border-red-700/25 bg-red-50 px-4 py-2.5 text-xs text-red-900">
          {error}
        </div>
      )}

      {result && (
        <>
          {result.notes && result.notes.length > 0 && (
            <div
              role="status"
              className="rounded border border-amber-700/25 bg-amber-50 px-4 py-2 text-xs text-amber-900"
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
          <section className="hl-card rounded p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-medium text-[#0a0a0a]">
                  Launchpad Holdings ({result.items.filter((i) => i.isLaunchpadToken).length})
                </h2>
                <p className="text-xs text-[#525252]">
                  Launchpad tokens include conditional 24h survival odds when &ge; 30 cohort tokens are at risk at that age.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1" role="group" aria-label="Sort wallet tokens by">
                  <span className="mr-1 text-xs text-[#525252]">Sort:</span>
                  {SORT_OPTIONS.map((opt) => {
                    const active = sortBy === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setSortBy(opt.key)}
                        aria-pressed={active}
                        className={`hl-btn rounded-full px-2.5 py-1 text-[11px] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6b3a] ${
                          active
                            ? 'bg-[#1f6b3a] text-white'
                            : 'border border-black/15 bg-[#f8f8f8] text-[#0a0a0a] hover:border-black/30'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <span className="font-mono text-[11px] text-[#525252]">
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
                  <div className="rounded border border-black/10 bg-[#f8f8f8] px-4 py-8 text-center text-xs text-[#525252]">
                    No launchpad tokens found in this wallet.
                  </div>
                );
              }

              return (
                <>
                  {/* Mobile responsive cards (retains TokenAvatar coin logos) */}
                  <div className="divide-y divide-black/[0.08] sm:hidden">
                    {launchpadItems.map((item) => {
                      const statusChip =
                        item.status === 'alive'
                          ? 'hl-chip'
                          : item.status === 'dead'
                            ? 'hl-chip hl-chip--dead'
                            : 'hl-chip hl-chip--muted';
                      const statusText =
                        item.status === 'alive'
                          ? 'Alive'
                          : item.status === 'dead'
                            ? 'Dead'
                            : 'Unknown';
                      const cardBody = (
                        <div className="flex flex-col gap-2.5 py-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <TokenAvatar src={item.img} symbol={item.sym} size="md" />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="truncate text-sm font-medium text-[#0a0a0a]">
                                    {item.sym ?? 'Unknown'}
                                  </span>
                                  {item.inCohort && (
                                    <span className="rounded bg-[#e8f3ec] px-1.5 py-0.5 text-[10px] font-medium text-[#14532d]">
                                      Cohort
                                    </span>
                                  )}
                                </div>
                                <p className="truncate font-mono text-[11px] text-[#525252]">
                                  {item.dex ?? (item.program === 'token-2022' ? 'Token-2022' : 'SPL')} · {truncateMint(item.mint)}
                                </p>
                              </div>
                            </div>
                            <span className={`${statusChip} shrink-0`}>{statusText}</span>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            <div className="hl-kv px-2.5 py-1.5">
                              <span className="block font-mono text-[10px] text-[#525252]">24h Odds</span>
                              <span className="hl-num font-medium text-[#1f6b3a]">
                                {item.conditional24hOdds !== null
                                  ? `${(item.conditional24hOdds * 100).toFixed(1)}%`
                                  : item.inCohort && item.status === 'alive'
                                    ? 'Maturing'
                                    : '—'}
                              </span>
                            </div>
                            <div className="hl-kv px-2.5 py-1.5">
                              <span className="block font-mono text-[10px] text-[#525252]">Reserve</span>
                              <span className="hl-num font-medium text-[#0a0a0a]">
                                {formatUsd(item.res)}
                              </span>
                            </div>
                            <div className="hl-kv px-2.5 py-1.5">
                              <span className="block font-mono text-[10px] text-[#525252]">Balance</span>
                              <span className="hl-num font-medium text-[#0a0a0a]">
                                {formatBalance(item.uiAmount)}
                              </span>
                            </div>
                          </div>
                        </div>
                      );

                      return item.inCohort ? (
                        <button
                          key={item.mint}
                          type="button"
                          onClick={() => setSelectedMint(item.mint)}
                          className="w-full text-left transition-colors hover:bg-[#f8f8f8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6b3a]"
                        >
                          {cardBody}
                        </button>
                      ) : (
                        <div key={item.mint}>{cardBody}</div>
                      );
                    })}
                  </div>

                  {/* Desktop table (retains TokenAvatar coin logos) */}
                  <div className="hidden overflow-x-auto sm:block">
                    <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-black/10 text-[11px] uppercase tracking-wider text-[#525252]">
                        <th scope="col" className="py-2 pr-3 font-medium">Token</th>
                        <th scope="col" className="px-3 py-2 font-medium text-right">Balance</th>
                        <th scope="col" className="px-3 py-2 font-medium">Source / DEX</th>
                        <th scope="col" className="px-3 py-2 font-medium">Status</th>
                        <th scope="col" className="px-3 py-2 font-medium text-right">Reserve</th>
                        <th scope="col" className="px-3 py-2 font-medium text-right">24h Vol</th>
                        <th scope="col" className="py-2 pl-3 font-medium text-right">24h Survival Odds</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.07]">
                      {launchpadItems.map((item) => (
                        <tr
                          key={item.mint}
                          className={item.inCohort ? 'cursor-pointer transition-colors duration-150 hover:bg-[#f8f8f8]' : 'transition-colors duration-150 hover:bg-[#f8f8f8]'}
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
                                <span className="font-medium text-[#0a0a0a]">
                                  {item.sym ?? 'Unknown'}
                                </span>
                                <span className="font-mono text-[11px] text-[#525252]">
                                  {truncateMint(item.mint)}
                                </span>
                                <span className="rounded bg-[#e8f3ec] px-1.5 py-0.5 text-[10px] font-medium text-[#14532d]">
                                  Cohort
                                </span>
                              </button>
                            ) : (
                              <div className="flex items-center gap-2">
                                <TokenAvatar src={item.img} symbol={item.sym} size="sm" />
                                <span className="font-medium text-[#0a0a0a]">
                                  {item.sym ?? 'Unknown'}
                                </span>
                                <span className="font-mono text-[11px] text-[#525252]">
                                  {truncateMint(item.mint)}
                                </span>
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-[#0a0a0a]">
                            {formatBalance(item.uiAmount)}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-[#525252]">
                            {item.dex ?? (item.program === 'token-2022' ? 'Token-2022' : 'SPL')}
                            {item.ageHours !== null && (
                              <span className="ml-1.5 text-[11px] text-[#737373]">
                                ({formatAgeHours(item.ageHours)})
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[11px] font-medium ${
                                item.status === 'alive'
                                  ? 'bg-[#e8f3ec] text-[#14532d]'
                                  : item.status === 'dead'
                                    ? 'bg-[#fbeae8] text-[#8c1d13]'
                                    : 'bg-[#eeeeee] text-[#525252]'
                              }`}
                            >
                              {item.status === 'alive'
                                ? 'Alive'
                                : item.status === 'dead'
                                  ? 'Dead'
                                  : 'Unknown'}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-[#0a0a0a]">
                            {formatUsd(item.res)}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-[#0a0a0a]">
                            {formatUsd(item.vol24)}
                          </td>
                          <td className="py-2.5 pl-3 text-right font-mono">
                            {item.conditional24hOdds !== null ? (
                              <span className="font-medium text-[#1f6b3a]">
                                {(item.conditional24hOdds * 100).toFixed(1)}%
                              </span>
                            ) : item.inCohort && item.status === 'alive' ? (
                              <span className="text-xs text-[#737373]">Maturing</span>
                            ) : (
                              <span className="text-[#737373]">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                </>
              );
            })()}
          </section>

          {/* Other (Non-Launchpad) Tokens */}
          {(() => {
            const otherItems = result.items.filter((i) => !i.isLaunchpadToken);
            if (otherItems.length === 0) return null;
            return (
              <section className="hl-card rounded p-4">
                <button
                  type="button"
                  onClick={() => setShowOtherTokens((prev) => !prev)}
                  aria-expanded={showOtherTokens}
                  className="flex w-full items-center justify-between text-left text-xs font-medium text-[#0a0a0a] hover:text-[#1f6b3a] focus:outline-none focus-visible:underline"
                >
                  <span>Other tokens ({otherItems.length}) — not launchpad-matched</span>
                  <span className="font-mono text-[#525252]">{showOtherTokens ? 'Hide' : 'Show'}</span>
                </button>
                {showOtherTokens && (
                  <>
                    <div className="mt-3 divide-y divide-black/[0.08] sm:hidden">
                      {otherItems.map((item) => (
                        <div key={item.mint} className="flex items-center justify-between gap-3 py-2.5">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <TokenAvatar src={item.img} symbol={item.sym} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-medium text-[#0a0a0a]">
                                {item.sym ?? 'Unknown'}
                              </p>
                              <p className="truncate font-mono text-[11px] text-[#525252]">
                                {item.program === 'token-2022' ? 'Token-2022' : 'SPL'} · {truncateMint(item.mint)}
                              </p>
                            </div>
                          </div>
                          <div className="text-right text-xs">
                            <p className="hl-num font-medium text-[#0a0a0a]">{formatBalance(item.uiAmount)}</p>
                            <p className="hl-num text-[11px] text-[#525252]">{formatUsd(item.res)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 hidden overflow-x-auto sm:block">
                      <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-black/10 text-[11px] uppercase tracking-wider text-[#525252]">
                          <th scope="col" className="py-2 pr-3 font-medium">Token</th>
                          <th scope="col" className="px-3 py-2 font-medium text-right">Balance</th>
                          <th scope="col" className="px-3 py-2 font-medium">Program</th>
                          <th scope="col" className="py-2 pl-3 font-medium text-right">Reserve</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/[0.07]">
                        {otherItems.map((item) => (
                          <tr key={item.mint}>
                            <td className="py-2 pr-3">
                              <div className="flex items-center gap-2">
                                <TokenAvatar src={item.img} symbol={item.sym} size="sm" />
                                <span className="font-medium text-[#0a0a0a]">
                                  {item.sym ?? 'Unknown'}
                                </span>
                                <span className="font-mono text-[11px] text-[#525252]">
                                  {truncateMint(item.mint)}
                                </span>
                              </div>
                            </td>
                            <td className="px-3 py-2 text-right font-mono text-[#0a0a0a]">
                              {formatBalance(item.uiAmount)}
                            </td>
                            <td className="px-3 py-2 font-mono text-[#525252]">
                              {item.program === 'token-2022' ? 'Token-2022' : 'SPL'}
                            </td>
                            <td className="py-2 pl-3 text-right font-mono text-[#0a0a0a]">
                              {formatUsd(item.res)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  </>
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
