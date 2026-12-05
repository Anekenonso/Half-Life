import { Suspense } from 'react';
import { connection } from 'next/server';
import { DashboardClient } from '@/components/DashboardClient';
import { getServerConfig } from '@/lib/config';
import { loadAppRegistry } from '@/lib/registry';
import { computeCompare, computeStats, computeSurvivors } from '@/lib/stats';
import { computeEarlySignal } from '@/lib/survival';

async function DashboardLoader() {
  await connection();
  const cfg = getServerConfig();
  const { registry, source } = await loadAppRegistry(cfg.dataSource, cfg.registryRemoteUrl);
  const initialStats = computeStats(registry, 'all', 'default');
  const initialCompare = computeCompare(registry, 'default');
  const initialEarlySignal = computeEarlySignal(registry, 'default', 'all');
  const initialSurvivors = computeSurvivors(registry, {
    lp: 'all',
    preset: 'default',
    sort: 'res',
    limit: 50,
    offset: 0,
  });

  return (
    <DashboardClient
      initialStats={initialStats}
      initialCompare={initialCompare}
      initialEarlySignal={initialEarlySignal}
      initialSurvivors={initialSurvivors}
      dataSource={source}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-5">
          <div className="h-10 w-2/3 animate-pulse rounded bg-[#eeeeee]" />
          <div className="h-14 w-full animate-pulse rounded border border-black/10 bg-white" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="h-24 animate-pulse rounded border border-black/10 bg-white" />
            <div className="h-24 animate-pulse rounded border border-black/10 bg-white" />
            <div className="h-24 animate-pulse rounded border border-black/10 bg-white" />
            <div className="h-24 animate-pulse rounded border border-black/10 bg-white" />
          </div>
          <div className="h-72 w-full animate-pulse rounded border border-black/10 bg-white" />
        </div>
      }
    >
      <DashboardLoader />
    </Suspense>
  );
}
