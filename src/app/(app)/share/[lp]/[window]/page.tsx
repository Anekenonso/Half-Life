import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { CopyShareUrlButton } from '@/components/CopyShareUrlButton';
import { HalfLifeMark } from '@/components/HalfLifeMark';
import { getServerConfig } from '@/lib/config';
import { loadAppRegistry } from '@/lib/registry';
import {
  formatLaunchpadLabel,
  getWindowStat,
  isValidLaunchpad,
  parseSharePreset,
  parseShareWindow,
} from '@/lib/share';
import { computeStats } from '@/lib/stats';

interface SharePageProps {
  params: Promise<{ lp: string; window: string }>;
  searchParams: Promise<{ preset?: string | string[] }>;
}

export async function generateMetadata({
  params,
  searchParams,
}: SharePageProps): Promise<Metadata> {
  const { lp: rawLp, window: rawWin } = await params;
  const { preset: rawPreset } = await searchParams;
  const lp = decodeURIComponent(rawLp);
  const win = parseShareWindow(rawWin);
  const preset = parseSharePreset(rawPreset);

  if (!win) {
    return { title: 'Half-Life | Share Card' };
  }

  const label = formatLaunchpadLabel(lp);
  const ogUrl = `/api/og?lp=${encodeURIComponent(lp)}&window=${win}&preset=${preset}`;
  return {
    title: `${label} — ${win} Survival | Half-Life`,
    description: `Followed-from-birth ${win} survival rate for ${label} (${preset} rule). Data by CoinGecko API.`,
    openGraph: {
      title: `${label} — ${win} Token Survival`,
      description: `Kaplan-Meier survival rate at ${win} (${preset} alive rule).`,
      images: [
        {
          url: ogUrl,
          width: 1200,
          height: 630,
          alt: `${label} — ${win} Token Survival (${preset} rule)`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${label} — ${win} Token Survival`,
      description: `Kaplan-Meier survival rate at ${win} (${preset} alive rule).`,
      images: [ogUrl],
    },
  };
}

async function ShareCardLoader({ params, searchParams }: SharePageProps) {
  await connection();
  const { lp: rawLp, window: rawWin } = await params;
  const { preset: rawPreset } = await searchParams;
  const lp = decodeURIComponent(rawLp);
  const win = parseShareWindow(rawWin);
  const preset = parseSharePreset(rawPreset);

  if (!win) {
    notFound();
  }

  const cfg = getServerConfig();
  const { registry } = await loadAppRegistry(cfg.dataSource, cfg.registryRemoteUrl);

  if (!isValidLaunchpad(lp, registry.launchpads)) {
    notFound();
  }

  const stats = computeStats(registry, lp, preset);
  const stat = getWindowStat(stats, win);
  const label = formatLaunchpadLabel(lp);
  const sinceDate = new Date(stats.followedSince * 1000).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

  return (
    <div className="hl-fade-in mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#1f6b3a]">
            Shareable Cohort Card
          </p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight text-[#0a0a0a] sm:text-3xl">
            {label} — {win} Survival
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <CopyShareUrlButton />
          <Link
            href="/dashboard"
            className="hl-btn rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-medium text-[#0a0a0a] hover:border-black/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6b3a]"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>

      {/* Card Preview */}
      <article className="hl-card rounded p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/10 pb-4">
          <div className="flex items-center gap-2 text-sm font-medium text-[#0a0a0a]">
            <HalfLifeMark size={18} />
            <span>Half-Life</span>
            <span className="text-[#737373]">/</span>
            <span className="font-mono text-[#1f6b3a]">{label}</span>
          </div>
          <span className="rounded bg-[#eeeeee] px-2.5 py-0.5 text-xs capitalize text-[#0a0a0a]">
            {preset} rule · {win} window
          </span>
        </div>

        <div className="my-8">
          {stat ? (
            <>
              <p className="font-mono text-5xl font-medium tracking-tight text-[#0a0a0a]">
                {(stat.s * 100).toFixed(1)}%
              </p>
              <p className="mt-2 font-mono text-sm text-[#525252]">
                95% CI: {(stat.lo * 100).toFixed(1)}%–{(stat.hi * 100).toFixed(1)}% ({stat.n} at risk at {win})
              </p>
            </>
          ) : (
            <>
              <p className="font-mono text-3xl font-medium text-amber-800">Cohort Still Maturing</p>
              <p className="mt-2 text-sm text-[#525252]">
                {stats.n} tokens followed since {sinceDate}. Measuring {win} survival requires &ge; 30 tokens at risk.
              </p>
            </>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-black/10 pt-4 text-xs sm:grid-cols-3">
          <div className="hl-kv p-3">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#525252]">Followed Cohort</p>
            <p className="hl-num mt-1 text-base font-medium text-[#0a0a0a]">n = {stats.n}</p>
          </div>
          <div className="hl-kv p-3">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#525252]">Graduated</p>
            <p className="hl-num mt-1 text-base font-medium text-[#0a0a0a]">
              {stats.gradPct.toFixed(1)}%
            </p>
          </div>
          <div className="hl-kv p-3">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#525252]">Median Life</p>
            <p className="hl-num mt-1 text-base font-medium text-[#0a0a0a]">
              {stats.medianHours !== null ? `${stats.medianHours.toFixed(1)}h` : 'Not reached'}
            </p>
          </div>
        </div>
      </article>

      {/* Window switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#525252]">
        <div className="flex items-center gap-2">
          <span>Switch window:</span>
          {(['24h', '72h', '7d'] as const).map((w) => (
            <Link
              key={w}
              href={`/share/${encodeURIComponent(lp)}/${w}?preset=${preset}`}
              className={`hl-btn rounded-full border px-3 py-1 font-mono ${
                w === win
                  ? 'border-[#1f6b3a] bg-[#e8f3ec] font-medium text-[#14532d]'
                  : 'border-black/15 bg-white text-[#0a0a0a] hover:border-black/30'
              }`}
            >
              {w}
            </Link>
          ))}
        </div>
        <span>OG image rendered at 1200×630 PNG</span>
      </div>
    </div>
  );
}

export default function SharePage(props: SharePageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="h-8 w-1/2 animate-pulse rounded bg-[#eeeeee]" />
          <div className="h-64 animate-pulse rounded bg-[#eeeeee]" />
        </div>
      }
    >
      <ShareCardLoader {...props} />
    </Suspense>
  );
}
