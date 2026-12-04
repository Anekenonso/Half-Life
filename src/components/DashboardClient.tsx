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

  const s24Card = formatWindowCard(stats.headline.s24);
  const s72Card = formatWindowCard(stats.headline.s72);
  const s7dCard = formatWindowCard(stats.headline.s7d);

  return (
    <div className="space-y-6">
      {dataSource === 'fallback-seed' && (
        <div
          role="status"
          className="rounded-lg border border-amber-800/60 bg-amber-950/40 px-4 py-2 text-xs text-amber-200"
        >
          Live registry unreachable; showing saved snapshot.
        </div>
      )}

      {/* Headline */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-400">
            Followed-from-birth cohort
          </p>
          <h1 className="text-xl font-semibold leading-snug text-zinc-100 sm:text-2xl">
            {headlineSentence}
          </h1>
        </div>
        <Link
          href={`/share/${encodeURIComponent(lp)}/${windowKey}?preset=${preset}`}
          className="shrink-0 self-start rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-emerald-500 hover:text-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          Share {windowKey} Card
        </Link>
      </section>

      {/* Controls */}
      <section
        aria-label="Cohort filters"
        className="flex flex-col gap-4 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-zinc-300">
            <span className="font-medium text-zinc-400">Launchpad</span>
            <select
              value={lp}
              disabled={loading}
              onChange={(e) => refreshDashboard(e.target.value, preset)}
              className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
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
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : supported
                        ? 'border border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-zinc-500'
                        : 'border border-zinc-800 bg-zinc-950 text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {w}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Alive definition preset">
            <span className="mr-1 text-xs font-medium text-zinc-400">Alive rule:</span>
            {(['strict', 'default', 'loose'] as PresetKey[]).map((key) => {
              const active = preset === key;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={loading}
                  onClick={() => refreshDashboard(lp, key)}
                  aria-pressed={active}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    active
                      ? 'bg-zinc-100 text-zinc-950'
                      : 'border border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500'
                  }`}
                >
                  {PRESET_EXPLANATIONS[key].label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-zinc-400">{PRESET_EXPLANATIONS[preset].detail}</p>
        </div>
      </section>

      {error && (
        <div role="alert" className="rounded-lg border border-red-800/60 bg-red-950/40 px-4 py-2 text-xs text-red-200">
          {error}
        </div>
      )}

      {/* Survival Curve */}
      <SurvivalChart
        curve={stats.curve}
        medianHours={stats.medianHours}
        truncatedAt={stats.truncatedAt}
        n={stats.n}
      />

      {/* Stat Cards */}
      <section aria-label="Headline survival metrics" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="S(24h)" value={s24Card.value} subtext={s24Card.subtext} />
        <StatCard label="S(72h)" value={s72Card.value} subtext={s72Card.subtext} />
        <StatCard label="S(7d)" value={s7dCard.value} subtext={s7dCard.subtext} />
        <StatCard
          label="Graduated"
          value={`${stats.gradPct.toFixed(1)}%`}
          subtext={`Tokens completed curve (n = ${stats.n})`}
        />
        <StatCard
          label="Median Life"
          value={stats.medianHours !== null ? `${stats.medianHours.toFixed(1)}h` : 'Not reached'}
          subtext={stats.medianHours !== null ? '50% survival threshold' : 'S(t) > 50% so far'}
        />
      </section>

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
      <p className="text-xs text-zinc-400">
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
