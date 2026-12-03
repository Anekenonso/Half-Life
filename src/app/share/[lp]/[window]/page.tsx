import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { CopyShareUrlButton } from '@/components/CopyShareUrlButton';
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
  return {
    title: `${label} — ${win} Survival | Half-Life`,
    description: `Followed-from-birth ${win} survival rate for ${label} (${preset} rule). Data by CoinGecko API.`,
    openGraph: {
      title: `${label} — ${win} Token Survival`,
      description: `Kaplan-Meier survival rate at ${win} (${preset} alive rule).`,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${label} — ${win} Token Survival`,
      description: `Kaplan-Meier survival rate at ${win} (${preset} alive rule).`,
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
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-400">
            Shareable Cohort Card
          </p>
          <h1 className="mt-1 text-xl font-semibold text-zinc-100">
            {label} — {win} Survival
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <CopyShareUrlButton />
          <Link
            href="/"
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:border-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>

      {/* Card Preview */}
      <article className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <span>Half-Life</span>
            <span className="text-zinc-500">/</span>
            <span className="font-mono text-emerald-400">{label}</span>
          </div>
          <span className="rounded-full border border-zinc-700 bg-zinc-950 px-2.5 py-0.5 text-xs capitalize text-zinc-300">
            {preset} rule · {win} window
          </span>
        </div>

        <div className="my-8">
          {stat ? (
            <>
              <p className="font-mono text-5xl font-bold tracking-tight text-zinc-50">
                {(stat.s * 100).toFixed(1)}%
              </p>
              <p className="mt-2 font-mono text-sm text-zinc-300">
                95% CI: {(stat.lo * 100).toFixed(1)}%–{(stat.hi * 100).toFixed(1)}% ({stat.n} at risk at {win})
              </p>
            </>
          ) : (
            <>
              <p className="font-mono text-3xl font-bold text-amber-300">Cohort Still Maturing</p>
              <p className="mt-2 text-sm text-zinc-300">
                {stats.n} tokens followed since {sinceDate}. Measuring {win} survival requires &ge; 30 tokens at risk.
              </p>
            </>
          )}
        </div>

        <div className="grid grid-cols-3 gap-4 border-t border-zinc-800 pt-4 text-xs">
          <div>
            <p className="text-zinc-400">Followed Cohort</p>
            <p className="mt-1 font-mono text-base font-semibold text-zinc-100">n = {stats.n}</p>
          </div>
          <div>
            <p className="text-zinc-400">Graduated</p>
            <p className="mt-1 font-mono text-base font-semibold text-zinc-100">
              {stats.gradPct.toFixed(1)}%
            </p>
          </div>
          <div>
            <p className="text-zinc-400">Median Life</p>
            <p className="mt-1 font-mono text-base font-semibold text-zinc-100">
              {stats.medianHours !== null ? `${stats.medianHours.toFixed(1)}h` : 'Not reached'}
            </p>
          </div>
        </div>
      </article>

      {/* Window switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400">
        <div className="flex items-center gap-2">
          <span>Switch window:</span>
          {(['24h', '72h', '7d'] as const).map((w) => (
            <Link
              key={w}
              href={`/share/${encodeURIComponent(lp)}/${w}?preset=${preset}`}
              className={`rounded border px-2.5 py-1 font-mono ${
                w === win
                  ? 'border-emerald-500 bg-emerald-950/50 text-emerald-300'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600'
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
          <div className="h-8 w-1/2 animate-pulse rounded bg-zinc-800" />
          <div className="h-64 animate-pulse rounded-2xl bg-zinc-900" />
        </div>
      }
    >
      <ShareCardLoader {...props} />
    </Suspense>
  );
}
