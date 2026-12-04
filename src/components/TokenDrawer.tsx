'use client';

import { useEffect, useState } from 'react';
import type { ParsedTokenInfo } from '@/lib/coingecko';
import type { PresetKey } from '@/lib/config';
import type { TokenDetail } from '@/lib/stats';
import { formatAgeHours, formatUsd } from '@/lib/format';
import { TokenAvatar } from './TokenAvatar';

interface TokenDrawerProps {
  mint: string | null;
  preset: PresetKey;
  onClose: () => void;
}

function formatUtcTimestamp(epochSec: number): string {
  return new Date(epochSec * 1000).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
    hour12: false,
  }) + ' UTC';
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

  useEffect(() => {
    if (!mint) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mint, onClose]);

  if (!mint) return null;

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
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs" onClick={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Token survival details"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-zinc-800 bg-zinc-950 p-5 text-zinc-100 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-zinc-800 pb-4">
          <div className="flex min-w-0 items-start gap-3">
            <TokenAvatar
              src={liveInfo?.imageUrl ?? detail?.img}
              symbol={liveInfo?.symbol ?? detail?.sym}
              size="lg"
            />
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-emerald-400">
                Token Cohort Record
              </p>
              <h2 className="mt-0.5 truncate text-lg font-semibold text-zinc-100">
                {liveInfo?.symbol ?? detail?.sym ?? 'Token'}
              </h2>
              <div className="mt-1 flex items-center gap-2">
                <code className="truncate font-mono text-xs text-zinc-400">{mint}</code>
                <button
                  type="button"
                  onClick={() => copyMint(mint)}
                  className="shrink-0 rounded border border-zinc-700 px-2 py-0.5 text-[11px] text-zinc-300 hover:border-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close token details"
            className="rounded-lg border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 hover:border-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            Close
          </button>
        </div>

        <div className="mt-4 flex-1 space-y-5">
          {loading && (
            <div className="space-y-3">
              <div className="h-16 animate-pulse rounded-lg bg-zinc-900" />
              <div className="h-28 animate-pulse rounded-lg bg-zinc-900" />
              <div className="h-28 animate-pulse rounded-lg bg-zinc-900" />
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-lg border border-red-800/60 bg-red-950/40 px-3 py-2 text-xs text-red-200">
              {error}
            </div>
          )}

          {!loading && !error && detail && (
            <>
              {/* Status summary */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-3">
                  <p className="text-[11px] uppercase tracking-wider text-zinc-400">
                    Status ({detail.preset})
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-sm font-semibold">
                    <span
                      className={`inline-block h-2 w-2 rounded-full ${
                        detail.status === 'alive' ? 'bg-emerald-400' : 'bg-red-400'
                      }`}
                    />
                    {detail.status === 'alive' ? 'Alive' : 'Dead'}
                  </p>
                </div>
                <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-3">
                  <p className="text-[11px] uppercase tracking-wider text-zinc-400">Observed Age</p>
                  <p className="mt-1 font-mono text-sm font-semibold text-zinc-100">
                    {formatAgeHours(detail.ageHours)}
                  </p>
                </div>
              </div>

              {/* Conditional 24h survival odds */}
              <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-3">
                <p className="text-[11px] uppercase tracking-wider text-zinc-400">
                  Conditional 24h Survival Odds
                </p>
                {detail.status === 'dead' ? (
                  <p className="mt-1 text-xs text-zinc-400">
                    Token is already classified dead under the {detail.preset} rule.
                  </p>
                ) : detail.conditional24h.odds !== null ? (
                  <p className="mt-1 text-xs text-zinc-200">
                    <span className="font-mono text-base font-semibold text-emerald-400">
                      {(detail.conditional24h.odds * 100).toFixed(1)}%
                    </span>{' '}
                    chance of still being alive 24h from now, based on{' '}
                    <span className="font-mono">{detail.conditional24h.lp}</span> cohort.
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-zinc-400">
                    Cohort still maturing at this age (requires &ge; 30 tokens at risk at age + 24h).
                  </p>
                )}
              </div>

              {/* Birth vs Latest metrics */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                    Birth Hour (m0)
                  </p>
                  <dl className="mt-2 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <dt className="text-zinc-400">Reserve</dt>
                      <dd className="font-mono text-zinc-100">{formatUsd(detail.m0.res)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-zinc-400">1h Txs</dt>
                      <dd className="font-mono text-zinc-100">{detail.m0.tx1h ?? '—'}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-zinc-400">1h Vol</dt>
                      <dd className="font-mono text-zinc-100">{formatUsd(detail.m0.vol1h)}</dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                    Latest Check
                  </p>
                  <dl className="mt-2 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <dt className="text-zinc-400">Reserve</dt>
                      <dd className="font-mono text-zinc-100">{formatUsd(detail.last.res)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-zinc-400">24h Vol</dt>
                      <dd className="font-mono text-zinc-100">{formatUsd(detail.last.vol24)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-zinc-400">Graduated</dt>
                      <dd className="font-mono text-zinc-100">
                        {detail.grad !== null ? 'Yes' : 'No'}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              {/* Preset breakdown */}
              <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                  Alive Rule Breakdown (2-Strike Rule)
                </p>
                <div className="mt-2 divide-y divide-zinc-800/70 text-xs">
                  {(['strict', 'default', 'loose'] as PresetKey[]).map((key) => {
                    const p = detail.presets[key];
                    return (
                      <div key={key} className="flex items-center justify-between py-2">
                        <span className="capitalize text-zinc-200">{key}</span>
                        <span className="font-mono text-zinc-400">Strikes: {p.k}/2</span>
                        <span
                          className={`font-mono font-medium ${
                            p.status === 'alive' ? 'text-emerald-400' : 'text-red-400'
                          }`}
                        >
                          {p.status === 'alive'
                            ? 'Alive'
                            : `Dead @ ${formatAgeHours(p.deadAgeHours ?? 0)}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Timeline metadata */}
              <dl className="space-y-1.5 rounded-lg border border-zinc-800 bg-zinc-900/30 p-3 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-zinc-400">Launchpad</dt>
                  <dd className="font-mono text-zinc-200">{detail.dex}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-zinc-400">Born</dt>
                  <dd className="font-mono text-zinc-300">{formatUtcTimestamp(detail.born)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-zinc-400">First Seen</dt>
                  <dd className="font-mono text-zinc-300">{formatUtcTimestamp(detail.seen)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-zinc-400">Last Checked</dt>
                  <dd className="font-mono text-zinc-300">{formatUtcTimestamp(detail.chk)}</dd>
                </div>
              </dl>

              {/* Live Security Signals (CoinGecko Token Info) */}
              <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                    Security Signals (Live)
                  </p>
                  {liveInfo?.gtVerified && (
                    <span className="rounded bg-emerald-950/70 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                      GT Verified
                    </span>
                  )}
                </div>

                {liveInfo ? (
                  <dl className="mt-2 space-y-1.5 text-xs">
                    <div className="flex justify-between gap-2">
                      <dt className="text-zinc-400">GT Score</dt>
                      <dd className="font-mono text-zinc-200">
                        {liveInfo.gtScore !== null ? `${liveInfo.gtScore.toFixed(1)} / 100` : '—'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-zinc-400">Mint Authority</dt>
                      <dd className="font-mono text-zinc-200">
                        {liveInfo.mintAuthority ? 'Present' : 'Renounced / None'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-zinc-400">Freeze Authority</dt>
                      <dd className="font-mono text-zinc-200">
                        {liveInfo.freezeAuthority ? 'Present' : 'Renounced / None'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-zinc-400">Honeypot Flag</dt>
                      <dd className="font-mono text-zinc-200">
                        {liveInfo.isHoneypot === null
                          ? '—'
                          : String(liveInfo.isHoneypot)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-zinc-400">Holders</dt>
                      <dd className="font-mono text-zinc-200">
                        {liveInfo.holdersCount !== null
                          ? liveInfo.holdersCount.toLocaleString()
                          : '—'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-zinc-400">Top 10 Concentration</dt>
                      <dd className="font-mono text-zinc-200">
                        {liveInfo.top10Pct !== null ? `${liveInfo.top10Pct.toFixed(1)}%` : '—'}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="mt-2 text-xs text-zinc-400">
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
                  className="flex-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-center text-xs font-medium text-zinc-200 hover:border-emerald-500 hover:text-emerald-300"
                >
                  {liveInfo?.coingeckoCoinId ? 'CoinGecko' : 'GeckoTerminal'}
                </a>
                <a
                  href={`https://solscan.io/token/${encodeURIComponent(mint)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-center text-xs font-medium text-zinc-200 hover:border-emerald-500 hover:text-emerald-300"
                >
                  Solscan
                </a>
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
