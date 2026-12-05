import { ImageResponse } from 'next/og';
import { getServerConfig } from '@/lib/config';
import { loadAppRegistry } from '@/lib/registry';
import {
  formatLaunchpadLabel,
  getWindowStat,
  isValidLaunchpad,
  parseShareWindow,
} from '@/lib/share';
import { computeStats } from '@/lib/stats';

export const alt = 'Half-Life Solana Launchpad Survival Card';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function Image({
  params,
}: {
  params: Promise<{ lp: string; window: string }>;
}) {
  const { lp: rawLp, window: rawWin } = await params;
  const lp = decodeURIComponent(rawLp);
  const win = parseShareWindow(rawWin) ?? '24h';

  const cfg = getServerConfig();
  const { registry } = await loadAppRegistry(cfg.dataSource, cfg.registryRemoteUrl);
  const validLp = isValidLaunchpad(lp, registry.launchpads) ? lp : 'all';
  const stats = computeStats(registry, validLp, 'default');
  const stat = getWindowStat(stats, win);
  const label = formatLaunchpadLabel(validLp);

  const mainValue = stat ? `${(stat.s * 100).toFixed(1)}%` : 'Maturing';
  const subValue = stat
    ? `95% CI ${(stat.lo * 100).toFixed(1)}%–${(stat.hi * 100).toFixed(1)}% · ${stat.n} at risk at ${win}`
    : `n = ${stats.n} followed · Requires >= 30 tokens at risk at ${win}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#09090b',
          color: '#f4f4f5',
          padding: '56px 64px',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Top bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '18px',
                height: '18px',
                borderRadius: '9999px',
                backgroundColor: '#10b981',
              }}
            />
            <span style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.02em' }}>
              Half-Life
            </span>
            <span style={{ fontSize: '24px', color: '#71717a' }}>|</span>
            <span style={{ fontSize: '26px', color: '#34d399', fontWeight: 600 }}>{label}</span>
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: '22px',
              color: '#d4d4d8',
              border: '1px solid #27272a',
              backgroundColor: '#18181b',
              borderRadius: '9999px',
              padding: '8px 20px',
            }}
          >
            {`${win} Survival · Default Rule`}
          </div>
        </div>

        {/* Center stat */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <span style={{ fontSize: '24px', color: '#a1a1aa', textTransform: 'uppercase' }}>
            Followed-from-birth survival rate at {win}
          </span>
          <span
            style={{
              fontSize: stat ? '116px' : '84px',
              fontWeight: 800,
              lineHeight: 1,
              color: stat ? '#fafafa' : '#fcd34d',
            }}
          >
            {mainValue}
          </span>
          <span style={{ fontSize: '26px', color: '#d4d4d8' }}>{subValue}</span>
        </div>

        {/* Bottom metrics */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid #27272a',
            paddingTop: '28px',
            fontSize: '22px',
            color: '#a1a1aa',
          }}
        >
          <div style={{ display: 'flex', gap: '48px' }}>
            <span>Cohort: n = {stats.n}</span>
            <span>Graduated: {stats.gradPct.toFixed(1)}%</span>
            <span>
              Median: {stats.medianHours !== null ? `${stats.medianHours.toFixed(1)}h` : 'Not reached'}
            </span>
          </div>
          <span style={{ color: '#71717a' }}>Data by CoinGecko API</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
