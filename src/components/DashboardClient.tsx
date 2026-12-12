'use client';

import Link from 'next/link';
import { useCallback, useRef, useState } from 'react';
import type { PresetKey } from '@/lib/config';
import type { CompareRow, StatsResponse, SurvivorsResponse, SurvivorSortKey } from '@/lib/stats';
import type { EarlySignalResult, WindowStat } from '@/lib/survival';
import { EarlySignalPanel } from './EarlySignalPanel';
import { LaunchpadTable } from './LaunchpadTable';
import { StatCard } from './StatCard';
import { SurvivalChart } from './SurvivalChart';
import { SurvivorsTable } from './SurvivorsTable';
import { TokenDrawer } from './TokenDrawer';
import { Button, buttonClassName } from './ui/Button';
import { Card, StatusBanner } from './ui/Card';
import { SegmentedControl } from './ui/SegmentedControl';

type WindowKey = '24h' | '72h' | '7d';

interface DashboardClientProps {
  initialStats: StatsResponse;
  initialCompare: CompareRow[];
  initialEarlySignal: EarlySignalResult;
  initialSurvivors: SurvivorsResponse;
  initialWindow?: WindowKey;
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
    return { value: 'Under 30 at risk', subtext: 'Not shown until 30 tokens are at risk' };
  }
  const pct = (stat.s * 100).toFixed(1);
  const lo = (stat.lo * 100).toFixed(1);
  const hi = (stat.hi * 100).toFixed(1);
  return {
    value: `${pct}%`,
    subtext: `95% CI ${lo}%–${hi}% (n = ${stat.n})`,
  };
}

function syncUrlParams(lp: string, preset: PresetKey, windowKey: WindowKey) {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  if (lp === 'all') params.delete('lp');
  else params.set('lp', lp);
  if (preset === 'default') params.delete('preset');
  else params.set('preset', preset);
  if (windowKey === '24h') params.delete('window');
  else params.set('window', windowKey);
  const qs = params.toString();
  const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  window.history.replaceState(null, '', nextUrl);
}

export function DashboardClient({
  initialStats,
  initialCompare,
  initialEarlySignal,
  initialSurvivors,
  initialWindow = '24h',
  dataSource,
}: DashboardClientProps) {
  const [stats, setStats] = useState<StatsResponse>(initialStats);
  const [compareRows, setCompareRows] = useState<CompareRow[]>(initialCompare);
  const [earlySignal, setEarlySignal] = useState<EarlySignalResult>(initialEarlySignal);
  const [survivors, setSurvivors] = useState<SurvivorsResponse>(initialSurvivors);
  const [lp, setLp] = useState<string>(initialStats.lp);
  const [preset, setPreset] = useState<PresetKey>(initialStats.preset);
  const [sort, setSort] = useState<SurvivorSortKey>(initialSurvivors.sort);
  const [query, setQuery] = useState('');
  const [windowKey, setWindowKey] = useState<WindowKey>(initialWindow);
  const [selectedMint, setSelectedMint] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [nowSec] = useState(() => Math.floor(Date.now() / 1000));
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const reqIdRef = useRef(0);

  const refreshDashboard = useCallback(
    async (
      nextLp: string,
      nextPreset: PresetKey,
      nextSort: SurvivorSortKey = sort,
      nextWindow: WindowKey = windowKey
    ) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const reqId = ++reqIdRef.current;

      const presetChanged = nextPreset !== preset;
      setLoading(true);
      setError(null);
      try {
        const requests: Promise<Response>[] = [
          fetch(
            `/api/stats?lp=${encodeURIComponent(nextLp)}&preset=${encodeURIComponent(nextPreset)}`,
            { signal: controller.signal }
          ),
          fetch(
            `/api/survivors?lp=${encodeURIComponent(nextLp)}&preset=${encodeURIComponent(
              nextPreset
            )}&sort=${encodeURIComponent(nextSort)}&limit=50&q=${encodeURIComponent(query)}`,
            { signal: controller.signal }
          ),
          fetch(
            `/api/stats/early-signal?lp=${encodeURIComponent(nextLp)}&preset=${encodeURIComponent(
              nextPreset
            )}`,
            { signal: controller.signal }
          ),
        ];
        if (presetChanged) {
          requests.push(
            fetch(`/api/stats/compare?preset=${encodeURIComponent(nextPreset)}`, {
              signal: controller.signal,
            })
          );
        }

        const responses = await Promise.all(requests);
        if (responses.some((r) => !r.ok)) {
          throw new Error('Could not load cohort statistics');
        }

        const statsJson = (await responses[0].json()) as StatsResponse;
        const survivorsJson = (await responses[1].json()) as SurvivorsResponse;
        const earlyJson = (await responses[2].json()) as EarlySignalResult;
        const compareJson =
          presetChanged && responses[3]
            ? ((await responses[3].json()) as { rows: CompareRow[] })
            : null;

        if (reqId !== reqIdRef.current) return;

        setLp(nextLp);
        setPreset(nextPreset);
        setSort(nextSort);
        syncUrlParams(nextLp, nextPreset, nextWindow);
        setStats(statsJson);
        setSurvivors(survivorsJson);
        setEarlySignal(earlyJson);

        if (compareJson) {
          setCompareRows(compareJson.rows);
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError' || reqId !== reqIdRef.current) return;
        setError('Unable to update stats right now. Showing last loaded view.');
      } finally {
        if (reqId === reqIdRef.current) {
          setLoading(false);
        }
      }
    },
    [preset, sort, windowKey, query]
  );

  async function refreshSurvivorsSort(nextSort: SurvivorSortKey) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const reqId = ++reqIdRef.current;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/survivors?lp=${encodeURIComponent(lp)}&preset=${encodeURIComponent(
          preset
        )}&sort=${encodeURIComponent(nextSort)}&limit=50&offset=0&q=${encodeURIComponent(query)}`,
        { signal: controller.signal }
      );
      if (!res.ok) throw new Error('Could not sort survivors');
      const json = (await res.json()) as SurvivorsResponse;
      if (reqId !== reqIdRef.current) return;
      setSort(nextSort);
      setSurvivors(json);
    } catch (err) {
      if ((err as Error)?.name === 'AbortError' || reqId !== reqIdRef.current) return;
      setError('Unable to update survivors list right now.');
    } finally {
      if (reqId === reqIdRef.current) {
        setLoading(false);
      }
    }
  }

  async function refreshSurvivorsPage(nextOffset: number) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const reqId = ++reqIdRef.current;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/survivors?lp=${encodeURIComponent(lp)}&preset=${encodeURIComponent(
          preset
        )}&sort=${encodeURIComponent(sort)}&limit=50&offset=${Math.max(0, nextOffset)}&q=${encodeURIComponent(query)}`,
        { signal: controller.signal }
      );
      if (!res.ok) throw new Error('Could not load survivors page');
      const json = (await res.json()) as SurvivorsResponse;
      if (reqId !== reqIdRef.current) return;
      setSurvivors(json);
    } catch (err) {
      if ((err as Error)?.name === 'AbortError' || reqId !== reqIdRef.current) return;
      setError('Unable to load survivors page right now.');
    } finally {
      if (reqId === reqIdRef.current) {
        setLoading(false);
      }
    }
  }

  const queryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  function handleQueryChange(nextQuery: string) {
    setQuery(nextQuery);
    if (queryTimerRef.current) clearTimeout(queryTimerRef.current);
    queryTimerRef.current = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const reqId = ++reqIdRef.current;
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/survivors?lp=${encodeURIComponent(lp)}&preset=${encodeURIComponent(preset)}&sort=${encodeURIComponent(sort)}&limit=50&offset=0&q=${encodeURIComponent(nextQuery)}`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error('Could not search survivors');
        const json = (await res.json()) as SurvivorsResponse;
        if (reqId !== reqIdRef.current) return;
        setSurvivors(json);
      } catch (err) {
        if ((err as Error)?.name === 'AbortError' || reqId !== reqIdRef.current) return;
        setError('Unable to search survivors right now.');
      } finally {
        if (reqId === reqIdRef.current) setLoading(false);
      }
    }, 300);
  }

  function handleWindowChange(nextWindow: WindowKey) {
    setWindowKey(nextWindow);
    syncUrlParams(lp, preset, nextWindow);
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
      ).toFixed(1)}% estimated survival at ${windowKey} (95% interval ${(
        activeWindowStat.lo * 100
      ).toFixed(1)} to ${(activeWindowStat.hi * 100).toFixed(1)}%, based on ${activeWindowStat.n} at risk).`
    : `${windowKey} not shown yet: fewer than 30 tokens at risk at that age (${stats.n.toLocaleString()} followed since ${sinceDate}).`;

  const activeStat = formatWindowCard(activeWindowStat);

  const windowOptions: Array<{ key: WindowKey; label: string; title: string; muted: boolean }> = (
    ['24h', '72h', '7d'] as WindowKey[]
  ).map((w) => {
    const supported =
      w === '24h'
        ? stats.headline.s24 !== null
        : w === '72h'
          ? stats.headline.s72 !== null
          : stats.headline.s7d !== null;
    return {
      key: w,
      label: w,
      title: supported ? `Show ${w} survival` : `${w} needs 30 tokens at risk`,
      muted: !supported,
    };
  });

  const presetOptions = (['strict', 'default', 'loose'] as PresetKey[]).map((key) => ({
    key,
    label: PRESET_EXPLANATIONS[key].label,
  }));

  return (
    <div className="hl-fade-in space-y-6">
      {dataSource === 'fallback-seed' && (
        <StatusBanner tone="warning">
          Live registry unreachable; showing saved snapshot.
        </StatusBanner>
      )}
      {nowSec - stats.updatedAt > 2 * 3600 && (
        <StatusBanner tone="warning">
          Registry data is stale: last updated {formatTimeAgo(stats.updatedAt)}. Figures below
          are a snapshot, not live.
        </StatusBanner>
      )}

      {/* Header */}
      <section className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-accent">
            <span>Followed-from-birth cohort</span>
            <span className="text-muted" aria-hidden="true">/</span>
            <span className="text-muted">n = {stats.n} · Since {sinceDate}</span>
          </div>
          <h1 className="text-2xl font-medium leading-snug tracking-tight text-foreground sm:text-3xl">
            Solana Launchpad Survival
          </h1>
          <p className="max-w-2xl text-sm text-muted">{headlineSentence}</p>
          <p className="max-w-2xl text-xs text-muted">
            Survival depends heavily on the alive rule: try Strict and Loose before quoting a
            single number. Expect a cliff just after 24h, when launch volume ages out of the
            rolling 24h-volume window. Graduation also means different things per launchpad, so
            compare launchpads with care.
          </p>
        </div>
        <Link
          href={`/share/${encodeURIComponent(lp)}/${windowKey}?preset=${preset}`}
          className={buttonClassName({
            variant: 'primary',
            size: 'md',
            className: 'shrink-0 self-start sm:self-end',
          })}
        >
          <span>Share {windowKey} Card</span>
          <span aria-hidden="true">&rarr;</span>
        </Link>
      </section>

      {/* Controls */}
      <Card
        aria-label="Cohort filters"
        aria-busy={loading}
        className="flex flex-col gap-3.5 !p-4 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-foreground">
            <span className="font-mono text-xs text-muted">
              Launchpad
            </span>
            <select
              value={lp}
              disabled={loading}
              onChange={(e) => refreshDashboard(e.target.value, preset)}
              className="rounded border border-border-strong bg-background px-2.5 py-1.5 font-mono text-xs text-foreground focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <option value="all">All launchpads</option>
              {stats.launchpads.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
          </label>

          <SegmentedControl
            label="Time window"
            options={windowOptions}
            value={windowKey}
            onChange={handleWindowChange}
            mono
          />

          {lp !== 'all' && (
            <Button
              variant="secondary"
              size="xs"
              disabled={loading}
              onClick={() => refreshDashboard('all', preset)}
              aria-label={`Clear launchpad filter ${lp}`}
            >
              <span className="font-mono">{lp}</span>
              <span aria-hidden="true">×</span>
            </Button>
          )}

          {loading && (
            <span role="status" className="font-mono text-xs text-muted">
              Updating…
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1.5 lg:items-end">
          <SegmentedControl
            label="Alive rule"
            showLabel
            options={presetOptions}
            value={preset}
            onChange={(nextPreset) => refreshDashboard(lp, nextPreset)}
            disabled={loading}
            activeTone="dark"
          />
          <p className="text-xs text-muted">{PRESET_EXPLANATIONS[preset].detail}</p>
        </div>
      </Card>

      {error && <StatusBanner tone="danger">{error}</StatusBanner>}

      {/* Balanced 4-column Headline Metrics */}
      <section
        aria-label="Headline survival metrics"
        aria-busy={loading}
        className={`grid grid-cols-2 gap-3 transition-opacity duration-150 lg:grid-cols-4 ${
          loading ? 'opacity-70' : 'opacity-100'
        }`}
      >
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
          subtext={
            lp === 'all'
              ? `${stats.launchpads.length} launchpads · ${formatTimeAgo(stats.updatedAt)}`
              : `${lp} · ${formatTimeAgo(stats.updatedAt)}`
          }
        />
      </section>

      {/* Survival Curve */}
      <SurvivalChart
        curve={stats.curve}
        medianHours={stats.medianHours}
        truncatedAt={stats.truncatedAt}
        n={stats.n}
        loading={loading}
      />

      {/* Launchpad Comparison Table */}
      <LaunchpadTable
        rows={compareRows}
        selectedLp={lp}
        preset={preset}
        windowKey={windowKey}
        loading={loading}
        onSelectLp={(nextLp) => refreshDashboard(nextLp, preset)}
      />

      {/* Early-Signal Panel */}
      <EarlySignalPanel data={earlySignal} loading={loading} />

      {/* Survivors Table */}
      <SurvivorsTable
        items={survivors.items}
        total={survivors.total}
        limit={survivors.limit}
        offset={survivors.offset}
        sort={sort}
        query={query}
        loading={loading}
        onQueryChange={handleQueryChange}
        onSortChange={refreshSurvivorsSort}
        onPageChange={refreshSurvivorsPage}
        onSelectToken={(mint) => setSelectedMint(mint)}
      />

      {/* Data freshness line */}
      <p className="text-xs text-muted">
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
