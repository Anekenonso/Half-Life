'use client';

import { useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { EarlySignalResult, TercileResult } from '@/lib/survival';
import { Badge, type BadgeVariant } from './ui/Badge';
import { ChartCard } from './ui/ChartCard';

interface EarlySignalPanelProps {
  data: EarlySignalResult;
  loading?: boolean;
}

interface MergedRow {
  t: number;
  low: number | null;
  mid: number | null;
  high: number | null;
}

const TERCILE_META: Record<
  TercileResult['label'],
  { title: string; color: string; dash?: string; badgeVariant: BadgeVariant }
> = {
  high: {
    title: 'High 1h activity',
    color: 'var(--accent)',
    dash: undefined,
    badgeVariant: 'success',
  },
  mid: {
    title: 'Mid 1h activity',
    color: 'var(--warning)',
    dash: '6 3',
    badgeVariant: 'warning',
  },
  low: {
    title: 'Low 1h activity',
    color: 'var(--muted)',
    dash: '2 3',
    badgeVariant: 'neutral',
  },
};

function buildMergedSeries(terciles: TercileResult[]): MergedRow[] {
  const byLabel = new Map<TercileResult['label'], TercileResult>();
  for (const t of terciles) {
    byLabel.set(t.label, t);
  }

  const times = new Set<number>([0]);
  for (const t of terciles) {
    for (const pt of t.curve) {
      times.add(Number(pt.t.toFixed(2)));
    }
  }
  const sortedTimes = Array.from(times).sort((a, b) => a - b);

  const evalStep = (tercile: TercileResult | undefined, t: number): number | null => {
    if (!tercile || tercile.curve.length === 0) return null;
    if (tercile.truncatedAt !== null && t > tercile.truncatedAt) return null;
    const maxCurveT = tercile.curve[tercile.curve.length - 1].t;
    if (t > maxCurveT && tercile.truncatedAt !== null) return null;

    let s = 1;
    for (const pt of tercile.curve) {
      if (pt.t <= t) {
        s = pt.s;
      } else {
        break;
      }
    }
    return Number((s * 100).toFixed(1));
  };

  return sortedTimes.map((t) => ({
    t,
    high: evalStep(byLabel.get('high'), t),
    mid: evalStep(byLabel.get('mid'), t),
    low: evalStep(byLabel.get('low'), t),
  }));
}

function formatS24(tercile: TercileResult): string {
  if (!tercile.s24) return 'Maturing (n < 30)';
  const pct = (tercile.s24.s * 100).toFixed(1);
  const lo = (tercile.s24.lo * 100).toFixed(1);
  const hi = (tercile.s24.hi * 100).toFixed(1);
  return `${pct}% (${lo}%–${hi}%)`;
}

export function EarlySignalPanel({ data, loading = false }: EarlySignalPanelProps) {
  const [showTable, setShowTable] = useState(false);

  const hasCurves = data.terciles.some((t) => t.curve.length > 0);
  const merged = hasCurves ? buildMergedSeries(data.terciles) : [];
  const isPositiveFinding = !data.finding.startsWith('No clear');

  const orderedTerciles = [...data.terciles].sort((a, b) => {
    const order = { high: 0, mid: 1, low: 2 };
    return order[a.label] - order[b.label];
  });

  return (
    <ChartCard
      title="Does early traction predict survival?"
      subtitle="Tokens seen within 60 minutes of birth, split into terciles by transactions observed by first sight."
      ariaLabel="Early traction survival signal"
      showTable={showTable}
      onToggleTable={() => setShowTable((prev) => !prev)}
      loading={loading}
    >
      <div
        role="status"
        className={`mb-4 rounded border px-3.5 py-2.5 text-xs font-medium ${
          isPositiveFinding
            ? 'border-accent/25 bg-accent-soft text-accent-soft-ink'
            : 'border-border bg-background text-muted'
        }`}
      >
        {data.finding}
      </div>

      {orderedTerciles.length > 0 && (
        <div className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {orderedTerciles.map((t) => {
            const meta = TERCILE_META[t.label];
            return (
              <div
                key={t.label}
                className="hl-kv px-3 py-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={meta.badgeVariant}>{meta.title}</Badge>
                  <span className="hl-num text-xs text-muted">n = {t.n}</span>
                </div>
                <p className="hl-num mt-2 text-sm font-medium text-foreground">
                  S(24h): {formatS24(t)}
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  Tx by first sight: {t.minTx1h.toLocaleString()}–{t.maxTx1h.toLocaleString()} ·
                  median seen at {t.medianSeenAgeMin.toFixed(0)}m
                </p>
              </div>
            );
          })}
        </div>
      )}

      {!hasCurves ? (
        <p className="text-xs text-muted">
          Curves will appear once at least 30 tokens in a tercile are at risk with observed death events.
        </p>
      ) : showTable ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-foreground">
            <caption className="sr-only">Early signal tercile thresholds</caption>
            <thead className="border-b border-border text-muted">
              <tr>
                <th scope="col" className="py-2 pr-4 font-medium">Tercile</th>
                <th scope="col" className="py-2 pr-4 font-medium">n</th>
                <th scope="col" className="py-2 pr-4 font-medium">Tx by first sight</th>
                <th scope="col" className="py-2 pr-4 font-medium">S(24h) (95% CI)</th>
                <th scope="col" className="py-2 font-medium">Truncated at</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {orderedTerciles.map((t) => (
                <tr key={t.label}>
                  <td className="py-2 pr-4 font-medium text-foreground">
                    {TERCILE_META[t.label].title}
                  </td>
                  <td className="hl-num py-2 pr-4">{t.n}</td>
                  <td className="hl-num py-2 pr-4">
                    {t.minTx1h.toLocaleString()}–{t.maxTx1h.toLocaleString()}
                  </td>
                  <td className="hl-num py-2 pr-4">{formatS24(t)}</td>
                  <td className="hl-num py-2">
                    {t.truncatedAt !== null ? `${t.truncatedAt.toFixed(1)}h` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          className="h-64 w-full sm:h-72"
          role="img"
          aria-label="Kaplan-Meier survival curves split by first-hour transaction tercile, with median and truncation markers"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={merged} margin={{ top: 10, right: 16, left: 0, bottom: 12 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="t"
                type="number"
                domain={[0, 'dataMax']}
                tickFormatter={(v) => `${v}h`}
                stroke="var(--muted)"
                fontSize={12}
              />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                stroke="var(--muted)"
                fontSize={12}
                width={44}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--card)',
                  borderColor: 'var(--border)',
                  borderRadius: '4px',
                  fontSize: '12px',
                  color: 'var(--foreground)',
                  boxShadow: '0 12px 24px -12px rgba(10, 10, 10, 0.16)',
                }}
                formatter={(value, name) => {
                  const pct = typeof value === 'number' ? `${value.toFixed(1)}%` : '—';
                  return [pct, String(name)];
                }}
                labelFormatter={(label) => `Age: ${label} hours`}
              />
              <Legend wrapperStyle={{ fontSize: '12px', color: 'var(--foreground)' }} />
              <Line
                type="stepAfter"
                dataKey="high"
                name={TERCILE_META.high.title}
                stroke={TERCILE_META.high.color}
                strokeWidth={2}
                dot={false}
                connectNulls={false}
                isAnimationActive={false}
              />
              <Line
                type="stepAfter"
                dataKey="mid"
                name={TERCILE_META.mid.title}
                stroke={TERCILE_META.mid.color}
                strokeWidth={2}
                strokeDasharray={TERCILE_META.mid.dash}
                dot={false}
                connectNulls={false}
                isAnimationActive={false}
              />
              <Line
                type="stepAfter"
                dataKey="low"
                name={TERCILE_META.low.title}
                stroke={TERCILE_META.low.color}
                strokeWidth={2}
                strokeDasharray={TERCILE_META.low.dash}
                dot={false}
                connectNulls={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}
