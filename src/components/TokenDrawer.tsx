'use client';

import { useEffect, useState } from 'react';
import type { ParsedTokenInfo } from '@/lib/coingecko';
import type { PresetKey } from '@/lib/config';
import type { TokenDetail } from '@/lib/stats';
import { displaySymbol, formatAgeHours, formatUsd } from '@/lib/format';
import { TokenAvatar } from './TokenAvatar';
import { Badge } from './ui/Badge';
import { Button, buttonClassName } from './ui/Button';
import { StatusBanner } from './ui/Card';
import { Drawer } from './ui/Drawer';

interface TokenDrawerProps {
  mint: string | null;
  preset: PresetKey;
  onClose: () => void;
}

function formatUtcTimestamp(epochSec: number): string {
  return (
    new Date(epochSec * 1000).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'UTC',
      hour12: false,
    }) + ' UTC'
  );
}

export function TokenDrawer({ mint, preset, onClose }: TokenDrawerProps) {
  const requestKey = mint ? `${mint}:${preset}` : null;
  const [result, setResult] = useState<{
    key: string;
    detail: TokenDetail | null;
    liveInfo: ParsedTokenInfo | null;
    liveStatus: 'ok' | 'unavailable' | 'error';
    error: string | null;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const loading = requestKey !== null && result?.key !== requestKey;
  const detail = requestKey !== null && result?.key === requestKey ? result.detail : null;
  const liveInfo = requestKey !== null && result?.key === requestKey ? result.liveInfo : null;
  const liveStatus =
    requestKey !== null && result?.key === requestKey ? result.liveStatus : 'unavailable';
  const error = requestKey !== null && result?.key === requestKey ? result.error : null;

  useEffect(() => {
    if (!mint || !requestKey) {
      return;
    }

    const controller = new AbortController();

    fetch(`/api/token/${encodeURIComponent(mint)}?preset=${encodeURIComponent(preset)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error('Could not load token details');
        }
        const json = (await res.json()) as {
          token: TokenDetail;
          liveInfo?: ParsedTokenInfo | null;
          liveStatus?: 'ok' | 'unavailable' | 'error';
        };
        setResult({
          key: requestKey,
          detail: json.token,
          liveInfo: json.liveInfo ?? null,
          liveStatus: json.liveStatus ?? 'unavailable',
          error: null,
        });
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setResult({
          key: requestKey,
          detail: null,
          liveInfo: null,
          liveStatus: 'error',
          error: 'Unable to load token details.',
        });
      });

    return () => controller.abort();
  }, [mint, preset, requestKey]);

  async function copyMint(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard may be unavailable in some contexts
    }
  }

  return (
    <Drawer open={mint !== null} onClose={onClose} ariaLabel="Token survival details">
      {mint && (
        <>
          <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
            <div className="flex min-w-0 items-start gap-3">
              <TokenAvatar
                src={liveInfo?.imageUrl ?? detail?.img}
                symbol={liveInfo?.symbol ?? detail?.sym}
                size="lg"
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-accent">
                  Token Cohort Record
                </p>
                <h2 className="mt-0.5 truncate text-lg font-medium text-foreground">
                  {displaySymbol(liveInfo?.symbol ?? detail?.sym) ?? 'Token'}
                </h2>
                <div className="mt-1 flex items-center gap-2">
                  <code className="min-w-0 max-w-full truncate font-mono text-xs text-muted">{mint}</code>
                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={() => copyMint(mint)}
                    className="min-w-14 shrink-0"
                  >
                    {copied ? 'Copied' : 'Copy'}
                  </Button>
                  <span className="sr-only" aria-live="polite">
                    {copied ? 'Token mint copied to clipboard' : ''}
                  </span>
                </div>
              </div>
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={onClose}
              aria-label="Close token details"
            >
              Close
            </Button>
          </div>

          <div className="mt-4 flex-1 space-y-5">
            {loading && (
              <div className="space-y-3" aria-busy="true" aria-label="Loading token details">
                <div className="h-16 animate-pulse rounded motion-reduce:animate-none bg-surface" />
                <div className="h-28 animate-pulse rounded motion-reduce:animate-none bg-surface" />
                <div className="h-28 animate-pulse rounded motion-reduce:animate-none bg-surface" />
              </div>
            )}

            {error && <StatusBanner tone="danger">{error}</StatusBanner>}

            {!loading && !error && detail && (
              <>
                {/* Status summary */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="hl-kv p-3">
                    <p className="text-xs text-muted">
                      Status ({detail.preset})
                    </p>
                    <p className="mt-1 flex items-center gap-2 text-sm font-medium">
                      <span
                        className={`inline-block h-2 w-2 rounded-full ${
                          detail.status === 'alive' ? 'bg-accent' : 'bg-danger'
                        }`}
                        aria-hidden="true"
                      />
                      {detail.status === 'alive'
                        ? 'Alive'
                        : detail.status === 'at-risk'
                          ? 'At risk'
                          : detail.status === 'unchecked'
                            ? 'Unchecked'
                            : 'Dead'}
                    </p>
                  </div>
                  <div className="hl-kv p-3">
                    <p className="text-xs text-muted">Observed Age</p>
                    <p className="hl-num mt-1 text-sm font-medium text-foreground">
                      {formatAgeHours(detail.ageHours)}
                    </p>
                  </div>
                </div>

                {/* Conditional 24h survival odds */}
                <div className="hl-kv p-3">
                  <p className="text-xs text-muted">
                    Conditional 24h Survival Odds
                  </p>
                  {detail.status !== 'alive' ? (
                    <p className="mt-1 text-xs text-muted">
                      {detail.status === 'dead'
                        ? `Token is already classified dead under the ${detail.preset} rule.`
                        : `Token is ${detail.status} under the ${detail.preset} rule, so conditional odds are not shown.`}
                    </p>
                  ) : detail.conditional24h.odds !== null ? (
                    <p className="mt-1 text-xs text-foreground">
                      <span className="hl-num text-base font-medium text-accent">
                        {(detail.conditional24h.odds * 100).toFixed(1)}%
                      </span>{' '}
                      chance of still being alive 24h from now, based on{' '}
                      <span className="font-mono">{detail.conditional24h.lp}</span> cohort.
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-muted">
                      Cohort still maturing at this age (requires &ge; 30 tokens at risk at age + 24h).
                    </p>
                  )}
                </div>

                {/* Birth vs Latest metrics */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="hl-kv p-3">
                    <p className="text-xs font-medium text-muted">
                      Birth Hour (m0)
                    </p>
                    <dl className="mt-2 space-y-1 text-xs">
                      <div className="flex justify-between">
                        <dt className="text-muted">Reserve</dt>
                        <dd className="hl-num text-foreground">{formatUsd(detail.m0.res)}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted">1h Txs</dt>
                        <dd className="hl-num text-foreground">{detail.m0.tx1h ?? '—'}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted">1h Vol</dt>
                        <dd className="hl-num text-foreground">{formatUsd(detail.m0.vol1h)}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="hl-kv p-3">
                    <p className="text-xs font-medium text-muted">
                      Latest Check
                    </p>
                    <dl className="mt-2 space-y-1 text-xs">
                      <div className="flex justify-between">
                        <dt className="text-muted">Reserve</dt>
                        <dd className="hl-num text-foreground">{formatUsd(detail.last.res)}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted">24h Vol</dt>
                        <dd className="hl-num text-foreground">{formatUsd(detail.last.vol24)}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted">Graduated</dt>
                        <dd className="font-mono text-foreground">
                          {detail.grad !== null ? 'Yes' : 'No'}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>

                {/* Preset breakdown */}
                <div className="hl-kv p-3">
                  <p className="text-xs font-medium text-muted">
                    Alive Rule Breakdown (2-Strike Rule)
                  </p>
                  <div className="mt-2 divide-y divide-border-subtle text-xs">
                    {(['strict', 'default', 'loose'] as PresetKey[]).map((key) => {
                      const p = detail.presets[key];
                      return (
                        <div key={key} className="flex items-center justify-between py-2">
                          <span className="capitalize text-foreground">{key}</span>
                          <span className="hl-num text-muted">Strikes: {p.k}/2</span>
                          <span
                            className={`hl-num font-medium ${
                              p.status === 'alive' ? 'text-accent-soft-ink' : 'text-danger'
                            }`}
                          >
                            {p.status === 'alive'
                              ? 'Alive'
                              : p.status === 'dead'
                                ? `Dead @ ${formatAgeHours(p.deadAgeHours ?? 0)}`
                                : p.status === 'unchecked'
                                  ? 'Unchecked'
                                  : 'At risk'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Timeline metadata */}
                <dl className="hl-kv space-y-1.5 p-3 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted">Launchpad</dt>
                    <dd className="font-mono text-foreground">{detail.dex}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted">Born</dt>
                    <dd className="hl-num text-foreground">{formatUtcTimestamp(detail.born)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted">First Seen</dt>
                    <dd className="hl-num text-foreground">{formatUtcTimestamp(detail.seen)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted">Last Checked</dt>
                    <dd className="hl-num text-foreground">{formatUtcTimestamp(detail.chk)}</dd>
                  </div>
                </dl>

                {/* Live Security Signals (CoinGecko Token Info) */}
                <div className="hl-kv p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-muted">
                      Security Signals (Live)
                    </p>
                    {liveInfo?.gtVerified && <Badge variant="success">GT Verified</Badge>}
                  </div>

                  {liveInfo ? (
                    <dl className="mt-2 space-y-1.5 text-xs">
                      <div className="flex justify-between gap-2">
                        <dt className="text-muted">GT Score</dt>
                        <dd className="hl-num text-foreground">
                          {liveInfo.gtScore !== null ? `${liveInfo.gtScore.toFixed(1)} / 100` : '—'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-muted">Mint Authority</dt>
                        <dd className="font-mono text-foreground">
                          {liveInfo.mintAuthority ? 'Present' : 'Renounced / None'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-muted">Freeze Authority</dt>
                        <dd className="font-mono text-foreground">
                          {liveInfo.freezeAuthority ? 'Present' : 'Renounced / None'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-muted">Honeypot Flag</dt>
                        <dd className="font-mono text-foreground">
                          {liveInfo.isHoneypot === null ? '—' : String(liveInfo.isHoneypot)}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-muted">Holders</dt>
                        <dd className="hl-num text-foreground">
                          {liveInfo.holdersCount !== null
                            ? liveInfo.holdersCount.toLocaleString()
                            : '—'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-muted">Top 10 Concentration</dt>
                        <dd className="hl-num text-foreground">
                          {liveInfo.top10Pct !== null ? `${liveInfo.top10Pct.toFixed(1)}%` : '—'}
                        </dd>
                      </div>
                    </dl>
                  ) : (
                    <p className="mt-2 text-xs text-muted">
                      {liveStatus === 'error'
                        ? 'Live security signals temporarily unavailable.'
                        : 'Live security data unavailable (no CoinGecko API key configured).'}
                    </p>
                  )}
                </div>

                {/* External Links */}
                <div className="flex flex-wrap gap-2">
                  <a
                    href={
                      liveInfo?.coingeckoCoinId
                        ? `https://www.coingecko.com/en/coins/${encodeURIComponent(liveInfo.coingeckoCoinId)}`
                        : `https://www.geckoterminal.com/solana/tokens/${encodeURIComponent(mint)}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClassName({
                      variant: 'secondary',
                      size: 'md',
                      className: 'flex-1 hover:border-accent hover:text-accent',
                    })}
                  >
                    {liveInfo?.coingeckoCoinId ? 'CoinGecko' : 'GeckoTerminal'}
                  </a>
                  <a
                    href={`https://solscan.io/token/${encodeURIComponent(mint)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClassName({
                      variant: 'secondary',
                      size: 'md',
                      className: 'flex-1 hover:border-accent hover:text-accent',
                    })}
                  >
                    Solscan
                  </a>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </Drawer>
  );
}
