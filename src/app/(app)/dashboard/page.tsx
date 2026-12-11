import { Suspense } from 'react';
import { connection } from 'next/server';
import { DashboardClient } from '@/components/DashboardClient';
import { getServerConfig, type PresetKey } from '@/lib/config';
import { loadAppRegistry } from '@/lib/registry';
import { computeCompare, computeStats, computeSurvivors } from '@/lib/stats';
import { computeEarlySignal } from '@/lib/survival';

type SearchParamsInput = Promise<{ lp?: string; preset?: string; window?: string }>;

async function DashboardLoader({ searchParams }: { searchParams: SearchParamsInput }) {
  await connection();
  const params = await searchParams;
  const cfg = getServerConfig();
  const { registry, source } = await loadAppRegistry(cfg.dataSource, cfg.registryRemoteUrl);

  const initialPreset: PresetKey =
    params.preset === 'strict' || params.preset === 'loose' ? params.preset : 'default';
  const initialWindow =
    params.window === '72h' || params.window === '7d' ? params.window : '24h';

  const initialCompare = computeCompare(registry, initialPreset);
  const validLaunchpads = new Set(initialCompare.map((r) => r.lp));
  const initialLp = params.lp && validLaunchpads.has(params.lp) ? params.lp : 'all';

  const initialStats = computeStats(registry, initialLp, initialPreset);
  const initialEarlySignal = computeEarlySignal(registry, initialPreset, initialLp);
  const initialSurvivors = computeSurvivors(registry, {
    lp: initialLp,
    preset: initialPreset,
    sort: 'newest',
    limit: 50,
    offset: 0,
  });

  return (
    <DashboardClient
      initialStats={initialStats}
      initialCompare={initialCompare}
      initialEarlySignal={initialEarlySignal}
      initialSurvivors={initialSurvivors}
      initialWindow={initialWindow}
      dataSource={source}
    />
  );
}

export default function DashboardPage({
  searchParams,
}: {
  searchParams: SearchParamsInput;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-5" role="status" aria-busy="true">
          <div className="h-10 w-2/3 animate-pulse rounded motion-reduce:animate-none bg-surface" />
          <div className="h-14 w-full animate-pulse rounded motion-reduce:animate-none border border-border bg-card" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="h-24 animate-pulse rounded motion-reduce:animate-none border border-border bg-card" />
            <div className="h-24 animate-pulse rounded motion-reduce:animate-none border border-border bg-card" />
            <div className="h-24 animate-pulse rounded motion-reduce:animate-none border border-border bg-card" />
            <div className="h-24 animate-pulse rounded motion-reduce:animate-none border border-border bg-card" />
          </div>
          <div className="h-72 w-full animate-pulse rounded motion-reduce:animate-none border border-border bg-card" />
        </div>
      }
    >
      <DashboardLoader searchParams={searchParams} />
    </Suspense>
  );
}
