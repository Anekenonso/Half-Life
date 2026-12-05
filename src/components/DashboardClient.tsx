'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { PresetKey } from '@/lib/config';
import type { CompareRow, StatsResponse, SurvivorsResponse, SurvivorSortKey } from '@/lib/stats';
import type { EarlySignalResult, WindowStat } from '@/lib/survival';
import { EarlySignalPanel } from './EarlySignalPanel';
import { LaunchpadTable } from './LaunchpadTable';
import { StatCard } from './StatCard';
import { SurvivalChart } from './SurvivalChart';
import { SurvivorsTable } from './SurvivorsTable';
import { TokenDrawer } from './TokenDrawer';

type WindowKey = '24h' | '72h' | '7d';

interface DashboardClientProps {
  initialStats: StatsResponse;
  initialCompare: CompareRow[];
  initialEarlySignal: EarlySignalResult;
  initialSurvivors: SurvivorsResponse;
  dataSource: 'remote' | 'seed' | 'fallback-seed';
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

function formatDateUtc(epochSec: number): string {
  return new Date(epochSec * 1000).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function formatTimeAgo(epochSec: number): string {
  const diffMin = Math.max(0, Math.round((Date.now() / 1000 - epochSec) / 60));
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 48) return `${diffHr}h ago`;
  return `${Math.round(diffHr / 24)}d ago`;
}

function formatWindowCard(stat: WindowStat | null): { value: string; subtext: string } {
  if (!stat) {
    return { value: 'Maturing', subtext: 'Requires >= 30 tokens at risk' };
  }
  const pct = (stat.s * 100).toFixed(1);
  const lo = (stat.lo * 100).toFixed(1);
  const hi = (stat.hi * 100).toFixed(1);
  return {
    value: `${pct}%`,
    subtext: `95% CI ${lo}%–${hi}% (n = ${stat.n})`,
  };
}

export function DashboardClient({
  initialStats,
  initialCompare,
  initialEarlySignal,
  initialSurvivors,
  dataSource,
}: DashboardClientProps) {
  const [stats, setStats] = useState<StatsResponse>(initialStats);
  const [compareRows, setCompareRows] = useState<CompareRow[]>(initialCompare);
  const [earlySignal, setEarlySignal] = useState<EarlySignalResult>(initialEarlySignal);
  const [survivors, setSurvivors] = useState<SurvivorsResponse>(initialSurvivors);
  const [lp, setLp] = useState<string>(initialStats.lp);
  const [preset, setPreset] = useState<PresetKey>(initialStats.preset);
  const [sort, setSort] = useState<SurvivorSortKey>(initialSurvivors.sort);
  const [windowKey, setWindowKey] = useState<WindowKey>('24h');
  const [selectedMint, setSelectedMint] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refreshDashboard(
    nextLp: string,
    nextPreset: PresetKey,
    nextSort: SurvivorSortKey = sort
  ) {
    const presetChanged = nextPreset !== preset;
    setLp(nextLp);
    setPreset(nextPreset);
    setSort(nextSort);
    setLoading(true);
    setError(null);
    try {
      const requests: Promise<Response>[] = [
        fetch(`/api/stats?lp=${encodeURIComponent(nextLp)}&preset=${encodeURIComponent(nextPreset)}`),
        fetch(
          `/api/survivors?lp=${encodeURIComponent(nextLp)}&preset=${encodeURIComponent(
            nextPreset
          )}&sort=${encodeURIComponent(nextSort)}&limit=50`
        ),
        fetch(
          `/api/stats/early-signal?lp=${encodeURIComponent(nextLp)}&preset=${encodeURIComponent(
            nextPreset
          )}`
        ),
      ];
      if (presetChanged) {
        requests.push(fetch(`/api/stats/compare?preset=${encodeURIComponent(nextPreset)}`));
      }

      const responses = await Promise.all(requests);
      if (responses.some((r) => !r.ok)) {
        throw new Error('Could not load cohort statistics');
      }

      const statsJson = (await responses[0].json()) as StatsResponse;
      const survivorsJson = (await responses[1].json()) as SurvivorsResponse;
      const earlyJson = (await responses[2].json()) as EarlySignalResult;
      setStats(statsJson);
      setSurvivors(survivorsJson);
      setEarlySignal(earlyJson);

      if (presetChanged && responses[3]) {
        const compareJson = (await responses[3].json()) as { rows: CompareRow[] };
        setCompareRows(compareJson.rows);
      }
    } catch {
      setError('Unable to update stats right now. Showing last loaded view.');
    } finally {
      setLoading(false);
    }
  }

  async function refreshSurvivorsSort(nextSort: SurvivorSortKey) {
    setSort(nextSort);
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/survivors?lp=${encodeURIComponent(lp)}&preset=${encodeURIComponent(
          preset
        )}&sort=${encodeURIComponent(nextSort)}&limit=50`
      );
      if (!res.ok) throw new Error('Could not sort survivors');
      const json = (await res.json()) as SurvivorsResponse;
      setSurvivors(json);
    } catch {
      setError('Unable to update survivors list right now.');
    } finally {
      setLoading(false);
    }
  }

  const activeWindowStat =
    windowKey === '24h'
      ? stats.headline.s24
      : windowKey === '72h'
        ? stats.headline.s72
        : stats.headline.s7d;

  const sinceDate = formatDateUtc(stats.followedSince);
  const headlineSentence = activeWindowStat
    ? `Of ${stats.n} Solana launchpad tokens followed from birth since ${sinceDate}, ${(
        activeWindowStat.s * 100
      ).toFixed(1)}% were still alive after ${windowKey} (95% interval ${(
        activeWindowStat.lo * 100
      ).toFixed(1)} to ${(activeWindowStat.hi * 100).toFixed(1)}%).`
    : `Cohort still maturing: ${stats.n} tokens followed since ${sinceDate}, ${windowKey} not yet measurable (requires >= 30 at risk).`;

  const activeStat = formatWindowCard(activeWindowStat);

  return (
    <div className="hl-fade-in space-y-6">
      {dataSource === 'fallback-seed' && (
        <div
          role="status"
          className="rounded border border-amber-700/25 bg-amber-50 px-4 py-2 text-xs text-amber-900"
        >
          Live registry unreachable; showing saved snapshot.
        </div>
      )}

      {/* Header */}
      <section className="flex flex-col gap-4 border-b border-black/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#1f6b3a]">
            <span>Followed-from-birth cohort</span>
            <span className="text-black/25" aria-hidden="true">/</span>
            <span className="text-[#525252]">n = {stats.n} · Since {sinceDate}</span>
          </div>
          <h1 className="text-2xl font-medium tracking-tight text-[#0a0a0a] sm:text-3xl">
            Solana Launchpad Survival
          </h1>
          <p className="max-w-2xl text-sm text-[#525252]">
            {headlineSentence}
          </p>
        </div>
        <Link
          href={`/share/${encodeURIComponent(lp)}/${windowKey}?preset=${preset}`}
          className="hl-btn inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-full bg-[#1f6b3a] px-4 py-2 text-xs font-medium text-white hover:bg-[#18572e] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6b3a] focus-visible:ring-offset-2 sm:self-end"
        >
          <span>Share {windowKey} Card</span>
          <span aria-hidden="true">&rarr;</span>
        </Link>
      </section>

      {/* Controls */}
      <section
        aria-label="Cohort filters"
        className="hl-card flex flex-col gap-3.5 p-4 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-[#0a0a0a]">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#525252]">
              Launchpad
            </span>
            <select
              value={lp}
              disabled={loading}
              onChange={(e) => refreshDashboard(e.target.value, preset)}
              className="rounded border border-black/15 bg-[#f8f8f8] px-2.5 py-1.5 font-mono text-xs text-[#0a0a0a] focus:border-[#1f6b3a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6b3a]"
            >
              <option value="all">All launchpads</option>
              {stats.launchpads.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-center gap-1" role="group" aria-label="Time window">
            {(['24h', '72h', '7d'] as WindowKey[]).map((w) => {
              const supported =
                w === '24h'
                  ? stats.headline.s24 !== null
                  : w === '72h'
                    ? stats.headline.s72 !== null
                    : stats.headline.s7d !== null;
              const active = windowKey === w;
              return (
                <button
                  key={w}
                  type="button"
                  onClick={() => setWindowKey(w)}
                  aria-pressed={active}
                  title={supported ? `Show ${w} survival` : `${w} cohort still maturing`}
                  className={`hl-btn rounded-full px-3.5 py-1.5 font-mono text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6b3a] ${
                    active
                      ? 'bg-[#1f6b3a] text-white'
                      : supported
                        ? 'border border-black/15 bg-[#f8f8f8] text-[#0a0a0a] hover:border-black/30 hover:bg-[#eeeeee]'
                        : 'border border-black/10 bg-[#f8f8f8] text-[#737373] hover:text-[#0a0a0a]'
                  }`}
                >
                  {w}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-1.5 lg:items-end">
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Alive definition preset">
            <span className="mr-1 font-mono text-[11px] uppercase tracking-wider text-[#525252]">
              Alive rule:
            </span>
            {(['strict', 'default', 'loose'] as PresetKey[]).map((key) => {
              const active = preset === key;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={loading}
                  onClick={() => refreshDashboard(lp, key)}
                  aria-pressed={active}
                  className={`hl-btn rounded-full px-3.5 py-1.5 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6b3a] ${
                    active
                      ? 'bg-[#0a0a0a] text-white'
                      : 'border border-black/15 bg-[#f8f8f8] text-[#0a0a0a] hover:border-black/30 hover:bg-[#eeeeee]'
                  }`}
                >
                  {PRESET_EXPLANATIONS[key].label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-[#525252]">{PRESET_EXPLANATIONS[preset].detail}</p>
        </div>
      </section>

      {error && (
        <div role="alert" className="rounded border border-red-700/25 bg-red-50 px-4 py-2 text-xs text-red-900">
          {error}
        </div>
      )}

      {/* Balanced 4-column Headline Metrics */}
      <section aria-label="Headline survival metrics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={`S(${windowKey})`} value={activeStat.value} subtext={activeStat.subtext} />
        <StatCard
          label="Graduated"
          value={`${stats.gradPct.toFixed(1)}%`}
          subtext={`Completed curve (n = ${stats.n})`}
        />
        <StatCard
          label="Median Life"
          value={stats.medianHours !== null ? `${stats.medianHours.toFixed(1)}h` : 'Not reached'}
          subtext={stats.medianHours !== null ? '50% survival threshold' : 'S(t) > 50% so far'}
        />
        <StatCard
          label="Cohort Size"
          value={`${stats.n}`}
          subtext={`${stats.launchpads.length} launchpads · ${formatTimeAgo(stats.updatedAt)}`}
        />
      </section>

      {/* Survival Curve */}
      <SurvivalChart
        curve={stats.curve}
        medianHours={stats.medianHours}
        truncatedAt={stats.truncatedAt}
        n={stats.n}
      />

      {/* Launchpad Comparison Table */}
      <LaunchpadTable
        rows={compareRows}
        selectedLp={lp}
        preset={preset}
        windowKey={windowKey}
        onSelectLp={(nextLp) => refreshDashboard(nextLp, preset)}
      />

      {/* Early-Signal Panel */}
      <EarlySignalPanel data={earlySignal} loading={loading} />

      {/* Survivors Table */}
      <SurvivorsTable
        items={survivors.items}
        total={survivors.total}
        sort={sort}
        loading={loading}
        onSortChange={refreshSurvivorsSort}
        onSelectToken={(mint) => setSelectedMint(mint)}
      />

      {/* Data freshness line */}
      <p className="text-xs text-[#525252]">
        Registry updated {formatTimeAgo(stats.updatedAt)}; {stats.n} tokens followed since{' '}
        {sinceDate}; sampled {stats.samplePerRunPerDex} launches per hour per launchpad.
      </p>

      {/* Token Detail Drawer */}
      <TokenDrawer
        mint={selectedMint}
        preset={preset}
        onClose={() => setSelectedMint(null)}
      />
    </div>
  );
}
