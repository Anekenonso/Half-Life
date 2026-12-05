import { Suspense } from 'react';
import { connection } from 'next/server';
import { LandingPage } from '@/components/LandingPage';
import { getServerConfig } from '@/lib/config';
import { loadAppRegistry } from '@/lib/registry';
import { computeCompare, computeStats, computeSurvivors } from '@/lib/stats';
import { computeEarlySignal } from '@/lib/survival';
import './landing.css';

const PALETTE_CSS = `
:root {
  --p-bg: #f8f8f8;
  --p-surface: #eeeeee;
  --p-ink: #0a0a0a;
  --p-muted: #525252;
  --p-accent: #1f6b3a;
  --p-accent-ink: #ffffff;
  --p-action: #1f6b3a;
  --p-action-ink: #ffffff;
  --p-inv-bg: #0a0a0a;
  --p-inv-surface: #171717;
  --p-inv-ink: #f8f8f8;
  --p-inv-muted: #939393;
  --p-inv-accent: #1f6b3a;
  --p-inv-accent-ink: #ffffff;
  --p-inv-action: #1f6b3a;
  --p-inv-action-ink: #ffffff;
  --font-display: "IBM Plex Sans", system-ui, sans-serif;
  --font-text: "IBM Plex Sans", system-ui, sans-serif;
  --font-mono: "IBM Plex Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
  --display-weight: 500;
  --display-tracking: -0.025em;
  --display-tracking-xl: -0.035em;
  --ly-scale: 0.98;
}
`;

async function LandingLoader() {
  await connection();
  const cfg = getServerConfig();
  const { registry } = await loadAppRegistry(cfg.dataSource, cfg.registryRemoteUrl);
  const stats = computeStats(registry, 'all', 'default');
  const compare = computeCompare(registry, 'default');
  const earlySignal = computeEarlySignal(registry, 'default', 'all');
  const survivors = computeSurvivors(registry, {
    lp: 'all',
    preset: 'default',
    sort: 'res',
    limit: 12,
    offset: 0,
  });

  return (
    <LandingPage
      stats={stats}
      compare={compare}
      earlySignal={earlySignal}
      survivors={survivors}
    />
  );
}

export default function HomePage() {
  return (
    <>
      <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      <link rel="stylesheet" href="/assets/system.css" data-hl-landing-style="true" />
      <link rel="stylesheet" href="/assets/ui/cards.css" data-hl-landing-style="true" />
      <link rel="stylesheet" href="/assets/motion/motion.css" data-hl-landing-style="true" />
      <link rel="stylesheet" href="/assets/backgrounds/backgrounds.css" data-hl-landing-style="true" />
      <link rel="stylesheet" href="/assets/layout/layout.css" data-hl-landing-style="true" />
      <link rel="stylesheet" href="/assets/icons/icon.css" data-hl-landing-style="true" />
      <link rel="stylesheet" href="/assets/diagrams/diagram.css" data-hl-landing-style="true" />
      <style data-hl-landing-style="true" dangerouslySetInnerHTML={{ __html: PALETTE_CSS }} />

      <script
        dangerouslySetInnerHTML={{
          __html: `document.documentElement.classList.add('m-enter');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700);document.documentElement.classList.add('mo-js');setTimeout(()=>document.documentElement.classList.add('mo-safe'),2500);`,
        }}
      />
      <script src="/assets/backgrounds/backgrounds.js" defer />

      <Suspense
        fallback={
          <main id="top" className="wrap" style={{ paddingTop: 120 }}>
            <h1>Survival analytics for Solana launchpad tokens</h1>
          </main>
        }
      >
        <LandingLoader />
      </Suspense>
    </>
  );
}
