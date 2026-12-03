import { Suspense } from 'react';
import { connection } from 'next/server';
import { DashboardClient } from '@/components/DashboardClient';
import { getServerConfig } from '@/lib/config';
import { loadAppRegistry } from '@/lib/registry';
import { computeStats } from '@/lib/stats';

async function DashboardLoader() {
  await connection();
  const cfg = getServerConfig();
  const { registry, source } = await loadAppRegistry(cfg.dataSource, cfg.registryRemoteUrl);
  const initialStats = computeStats(registry, 'all', 'default');

  return <DashboardClient initialStats={initialStats} dataSource={source} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-8 w-3/4 animate-pulse rounded bg-zinc-800" />
          <div className="h-72 w-full animate-pulse rounded-xl bg-zinc-900" />
        </div>
      }
    >
      <DashboardLoader />
    </Suspense>
  );
}
