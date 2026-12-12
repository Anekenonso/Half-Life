'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import type { PresetKey } from '@/lib/config';
import { displaySymbol, formatAgeHours, formatUsd, truncateMint } from '@/lib/format';
import type { WalletCheckSummary, WalletTokenResult } from '@/lib/wallet';
import { StatCard } from './StatCard';
import { TokenAvatar } from './TokenAvatar';
import { TokenDrawer } from './TokenDrawer';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { Card, EmptyState, KeyValueCell, StatusBanner } from './ui/Card';
import { SegmentedControl } from './ui/SegmentedControl';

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
  'at-risk': 1,
  unchecked: 2,
  dead: 3,
  unknown: 4,
};

function statusLabel(status: WalletTokenResult['status']): string {
  return status === 'alive'
    ? 'Alive'
    : status === 'at-risk'
      ? 'At risk'
      : status === 'unchecked'
        ? 'Unchecked'
        : status === 'dead'
          ? 'Dead'
          : 'Unknown';
}

const PRESET_EXPLANATIONS: Record<PresetKey, { label: string; detail: string }> = {
  strict: {
    label: 'Strict',
    detail: 'Alive requires >= $5,000 reserve and >= $1,000 24h volume',
  },
  default: {
    label: 'Default',
    detail: 'Alive requires >= $1,000 reserve and >= $100 24h volume',
  },
  loose: {
    label: 'Loose',
    detail: 'Alive requires >= $100 reserve and >= $10 24h volume',
  },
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

  const presetOptions = (['strict', 'default', 'loose'] as PresetKey[]).map((key) => ({
    key,
    label: PRESET_EXPLANATIONS[key].label,
  }));

  return (
    <div className="hl-fade-in space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="font-mono text-xs text-accent">
            Read-only public key lookup
          </p>
          <h1 className="text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
            Wallet Survival Check
          </h1>
          <p className="max-w-2xl text-sm text-muted">
            Inspect held SPL and Token-2022 tokens against the followed-from-birth survival cohort. Half-Life never requests signatures or transactions.
          </p>
        </div>
        <div className="hl-wallet-adapter shrink-0 self-start sm:self-end">
          <WalletMultiButton />
        </div>
      </section>

      {!rpcConfigured && (
        <StatusBanner tone="warning">
          Server Solana RPC (<code>SOLANA_RPC_URL</code>) is not configured yet. Set it in{' '}
          <code>.env</code> to enable live wallet checks.
        </StatusBanner>
      )}

      {/* Search + Preset Controls */}
      <Card aria-label="Wallet lookup controls" className="space-y-4 !p-4">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="wallet-address-input">
            Solana wallet address
          </label>
          <input
            id="wallet-address-input"
            name="wallet-address"
            type="text"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            placeholder="Paste a Solana wallet address (base58)…"
            className="flex-1 rounded border border-border-strong bg-background px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <div className="flex items-center gap-2">
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={loading || !rpcConfigured}
              className="px-5"
            >
              {loading ? 'Checking…' : 'Check Wallet'}
            </Button>
            {demoWallet && (
              <Button
                variant="secondary"
                size="md"
                disabled={loading || !rpcConfigured}
                onClick={() => {
                  setAddressInput(demoWallet);
                  void runCheck(demoWallet, preset);
                }}
              >
                Demo Wallet
              </Button>
            )}
          </div>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <SegmentedControl
            label="Alive rule"
            showLabel
            options={presetOptions}
            value={preset}
            onChange={handlePresetChange}
            disabled={loading}
            activeTone="dark"
            size="xs"
          />
          <p className="text-xs text-muted">{PRESET_EXPLANATIONS[preset].detail}</p>
        </div>
      </Card>

      {error && <StatusBanner tone="danger">{error}</StatusBanner>}

      {!result && !loading && !error && (
        <Card className="p-6">
          <EmptyState
            title="Ready for read-only inspection"
            description="Paste any Solana public key or connect a wallet above to classify held launchpad tokens as Alive, At risk or Dead and estimate 24h survival odds."
          />
        </Card>
      )}

      {result && (
        <>
          {result.notes && result.notes.length > 0 && (
            <StatusBanner tone="warning">{result.notes.join(' ')}</StatusBanner>
          )}

          {/* Summary */}
          <section
            aria-label="Wallet summary"
            aria-busy={loading}
            className={`grid grid-cols-2 gap-3 transition-opacity duration-150 lg:grid-cols-4 ${
              loading ? 'opacity-70' : 'opacity-100'
            }`}
          >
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
              label="Dead / At risk"
              value={`${result.summary.deadCount} / ${result.summary.atRiskCount ?? 0}`}
              subtext={`${result.summary.unknownCount} unpriced`}
            />
          </section>

          {/* Holdings Table */}
          <Card
            aria-label="Launchpad holdings"
            aria-busy={loading}
            className={loading ? 'opacity-70 transition-opacity duration-150' : ''}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-medium text-foreground">
                  Launchpad Holdings ({result.items.filter((i) => i.isLaunchpadToken).length})
                </h2>
                <p className="text-xs text-muted">
                  Launchpad tokens include conditional 24h survival odds when &ge; 30 cohort tokens are at risk at that age.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <SegmentedControl
                  label="Sort"
                  showLabel
                  options={SORT_OPTIONS}
                  value={sortBy}
                  onChange={setSortBy}
                  size="xs"
                />
                <span className="font-mono text-xs text-muted">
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
                return <EmptyState description="No launchpad tokens found in this wallet." />;
              }

              return (
                <>
                  {/* Mobile responsive cards */}
                  <div className="divide-y divide-border-subtle sm:hidden">
                    {launchpadItems.map((item) => {
                      const statusVariant =
                        item.status === 'alive'
                          ? 'success'
                          : item.status === 'dead'
                            ? 'danger'
                            : 'neutral';
                      const statusText = statusLabel(item.status);
                      const cardBody = (
                        <div className="flex flex-col gap-2.5 py-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <TokenAvatar src={item.img} symbol={item.sym} size="md" />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="truncate text-sm font-medium text-foreground">
                                    {displaySymbol(item.sym) ?? 'Unknown'}
                                  </span>
                                  {item.inCohort && <Badge variant="success">Cohort</Badge>}
                                </div>
                                <p className="truncate font-mono text-xs text-muted">
                                  {item.dex ?? (item.program === 'token-2022' ? 'Token-2022' : 'SPL')} · {truncateMint(item.mint)}
                                </p>
                              </div>
                            </div>
                            <Badge variant={statusVariant} className="shrink-0">
                              {statusText}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            <KeyValueCell
                              label="24h Odds"
                              value={
                                <span className="text-accent">
                                  {item.conditional24hOdds !== null
                                    ? `${(item.conditional24hOdds * 100).toFixed(1)}%`
                                    : item.inCohort && item.status === 'alive'
                                      ? 'Under 30 at risk'
                                      : '—'}
                                </span>
                              }
                            />
                            <KeyValueCell label="Reserve" value={formatUsd(item.res)} />
                            <KeyValueCell label="Balance" value={formatBalance(item.uiAmount)} />
                          </div>
                        </div>
                      );

                      return item.inCohort ? (
                        <button
                          key={item.mint}
                          type="button"
                          onClick={() => setSelectedMint(item.mint)}
                          className="w-full text-left transition-colors hover:bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {cardBody}
                        </button>
                      ) : (
                        <div key={item.mint}>{cardBody}</div>
                      );
                    })}
                  </div>

                  {/* Desktop table */}
                  <div className="hidden overflow-x-auto sm:block">
                    <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                      <caption className="sr-only">Launchpad token wallet checks</caption>
                      <thead>
                        <tr className="border-b border-border text-xs text-muted">
                          <th scope="col" className="py-2 pr-3 font-medium">Token</th>
                          <th scope="col" className="px-3 py-2 text-right font-medium">Balance</th>
                          <th scope="col" className="px-3 py-2 font-medium">Source / DEX</th>
                          <th scope="col" className="px-3 py-2 font-medium">Status</th>
                          <th scope="col" className="px-3 py-2 text-right font-medium">Reserve</th>
                          <th scope="col" className="px-3 py-2 text-right font-medium">24h Vol</th>
                          <th scope="col" className="py-2 pl-3 text-right font-medium">24h Survival Odds</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle">
                        {launchpadItems.map((item) => {
                          const statusVariant =
                            item.status === 'alive'
                              ? 'success'
                              : item.status === 'dead'
                                ? 'danger'
                                : 'neutral';
                          const statusText = statusLabel(item.status);

                          return (
                            <tr
                              key={item.mint}
                              className={`transition-colors duration-150 hover:bg-background ${
                                item.inCohort ? 'cursor-pointer' : ''
                              }`}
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
                                    className="flex items-center gap-2 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                  >
                                    <TokenAvatar src={item.img} symbol={item.sym} size="sm" />
                                    <span className="font-medium text-foreground">
                                      {displaySymbol(item.sym) ?? 'Unknown'}
                                    </span>
                                    <span className="font-mono text-xs text-muted">
                                      {truncateMint(item.mint)}
                                    </span>
                                    <Badge variant="success">Cohort</Badge>
                                  </button>
                                ) : (
                                  <div className="flex items-center gap-2">
                                    <TokenAvatar src={item.img} symbol={item.sym} size="sm" />
                                    <span className="font-medium text-foreground">
                                      {displaySymbol(item.sym) ?? 'Unknown'}
                                    </span>
                                    <span className="font-mono text-xs text-muted">
                                      {truncateMint(item.mint)}
                                    </span>
                                  </div>
                                )}
                              </td>
                              <td className="hl-num px-3 py-2.5 text-right text-foreground">
                                {formatBalance(item.uiAmount)}
                              </td>
                              <td className="px-3 py-2.5 font-mono text-muted">
                                {item.dex ?? (item.program === 'token-2022' ? 'Token-2022' : 'SPL')}
                                {item.ageHours !== null && (
                                  <span className="ml-1.5 text-xs text-muted">
                                    ({formatAgeHours(item.ageHours)})
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-2.5">
                                <Badge variant={statusVariant}>{statusText}</Badge>
                              </td>
                              <td className="hl-num px-3 py-2.5 text-right text-foreground">
                                {formatUsd(item.res)}
                              </td>
                              <td className="hl-num px-3 py-2.5 text-right text-foreground">
                                {formatUsd(item.vol24)}
                              </td>
                              <td className="hl-num py-2.5 pl-3 text-right">
                                {item.conditional24hOdds !== null ? (
                                  <span className="font-medium text-accent">
                                    {(item.conditional24hOdds * 100).toFixed(1)}%
                                  </span>
                                ) : item.inCohort && item.status === 'alive' ? (
                                  <span className="text-xs text-muted">Under 30 at risk</span>
                                ) : (
                                  <span className="text-muted">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              );
            })()}
          </Card>

          {/* Other (Non-Launchpad) Tokens */}
          {(() => {
            const otherItems = result.items.filter((i) => !i.isLaunchpadToken);
            if (otherItems.length === 0) return null;
            return (
              <Card className="!p-4">
                <button
                  type="button"
                  onClick={() => setShowOtherTokens((prev) => !prev)}
                  aria-expanded={showOtherTokens}
                  className="flex w-full items-center justify-between text-left text-xs font-medium text-foreground hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <span>Other tokens ({otherItems.length}) — not launchpad-matched</span>
                  <span className="font-mono text-muted">{showOtherTokens ? 'Hide' : 'Show'}</span>
                </button>
                {showOtherTokens && (
                  <>
                    <div className="mt-3 divide-y divide-border-subtle sm:hidden">
                      {otherItems.map((item) => (
                        <div key={item.mint} className="flex items-center justify-between gap-3 py-2.5">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <TokenAvatar src={item.img} symbol={item.sym} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-medium text-foreground">
                                {displaySymbol(item.sym) ?? 'Unknown'}
                              </p>
                              <p className="truncate font-mono text-xs text-muted">
                                {item.program === 'token-2022' ? 'Token-2022' : 'SPL'} · {truncateMint(item.mint)}
                              </p>
                            </div>
                          </div>
                          <div className="text-right text-xs">
                            <p className="hl-num font-medium text-foreground">{formatBalance(item.uiAmount)}</p>
                            <p className="hl-num text-xs text-muted">{formatUsd(item.res)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 hidden overflow-x-auto sm:block">
                      <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                        <caption className="sr-only">Other token wallet checks</caption>
                        <thead>
                          <tr className="border-b border-border text-xs text-muted">
                            <th scope="col" className="py-2 pr-3 font-medium">Token</th>
                            <th scope="col" className="px-3 py-2 text-right font-medium">Balance</th>
                            <th scope="col" className="px-3 py-2 font-medium">Program</th>
                            <th scope="col" className="py-2 pl-3 text-right font-medium">Reserve</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border-subtle">
                          {otherItems.map((item) => (
                            <tr key={item.mint}>
                              <td className="py-2 pr-3">
                                <div className="flex items-center gap-2">
                                  <TokenAvatar src={item.img} symbol={item.sym} size="sm" />
                                  <span className="font-medium text-foreground">
                                    {displaySymbol(item.sym) ?? 'Unknown'}
                                  </span>
                                  <span className="font-mono text-xs text-muted">
                                    {truncateMint(item.mint)}
                                  </span>
                                </div>
                              </td>
                              <td className="hl-num px-3 py-2 text-right text-foreground">
                                {formatBalance(item.uiAmount)}
                              </td>
                              <td className="px-3 py-2 font-mono text-muted">
                                {item.program === 'token-2022' ? 'Token-2022' : 'SPL'}
                              </td>
                              <td className="hl-num py-2 pl-3 text-right text-foreground">
                                {formatUsd(item.res)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </Card>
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
