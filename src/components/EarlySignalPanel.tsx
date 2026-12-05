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
  { title: string; color: string; dash?: string; badgeClass: string }
> = {
  high: {
    title: 'High 1h activity',
    color: '#1f6b3a',
    dash: undefined,
    badgeClass: 'border-[#1f6b3a]/25 bg-[#e8f3ec] text-[#14532d]',
  },
  mid: {
    title: 'Mid 1h activity',
    color: '#b45309',
    dash: '6 3',
    badgeClass: 'border-amber-700/25 bg-amber-50 text-amber-900',
  },
  low: {
    title: 'Low 1h activity',
    color: '#737373',
    dash: '2 3',
    badgeClass: 'border-black/15 bg-[#eeeeee] text-[#525252]',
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
  const isPositiveFinding = !data.finding.startsWith('No clear difference yet');

  // Display high -> mid -> low order for readability
  const orderedTerciles = [...data.terciles].sort((a, b) => {
    const order = { high: 0, mid: 1, low: 2 };
    return order[a.label] - order[b.label];
  });

  return (
    <section
      aria-label="Early traction survival signal"
      className={`hl-card rounded p-4 sm:p-6 ${
        loading ? 'opacity-70 transition-opacity' : ''
      }`}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-sm font-medium text-[#0a0a0a]">
            Does early traction predict survival?
          </h2>
          <p className="text-xs text-[#525252]">
            Tokens seen within 60 minutes of birth, split into terciles by first-hour transactions.
          </p>
        </div>
        {hasCurves && (
          <button
            type="button"
            onClick={() => setShowTable((prev) => !prev)}
            aria-pressed={showTable}
            className="hl-btn rounded-full border border-black/15 bg-[#f8f8f8] px-3.5 py-1.5 text-xs font-medium text-[#0a0a0a] hover:border-black/30 hover:bg-[#eeeeee] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6b3a]"
          >
            {showTable ? 'Show as chart' : 'Show as table'}
          </button>
        )}
      </div>

      <div
        role="status"
        className={`mb-4 rounded border px-3.5 py-2.5 text-xs font-medium ${
          isPositiveFinding
            ? 'border-[#1f6b3a]/25 bg-[#e8f3ec] text-[#14532d]'
            : 'border-black/10 bg-[#f8f8f8] text-[#525252]'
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
                className="rounded border border-black/10 bg-[#f8f8f8] px-3 py-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
                  >
                    {meta.title}
                  </span>
                  <span className="font-mono text-xs text-[#525252]">n = {t.n}</span>
                </div>
                <p className="mt-2 font-mono text-sm font-medium text-[#0a0a0a]">
                  S(24h): {formatS24(t)}
                </p>
                <p className="mt-0.5 text-[11px] text-[#525252]">
                  1h tx range: {t.minTx1h.toLocaleString()}–{t.maxTx1h.toLocaleString()}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {!hasCurves ? (
        <p className="text-xs text-[#525252]">
          Curves will appear once at least 30 tokens in a tercile are at risk with observed death events.
        </p>
      ) : showTable ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#0a0a0a]">
            <thead className="border-b border-black/10 text-[#525252]">
              <tr>
                <th className="py-2 pr-4 font-medium">Tercile</th>
                <th className="py-2 pr-4 font-medium">n</th>
                <th className="py-2 pr-4 font-medium">1h tx range</th>
                <th className="py-2 pr-4 font-medium">S(24h) (95% CI)</th>
                <th className="py-2 font-medium">Truncated at</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.07]">
              {orderedTerciles.map((t) => (
                <tr key={t.label}>
                  <td className="py-2 pr-4 font-medium text-[#0a0a0a]">
                    {TERCILE_META[t.label].title}
                  </td>
                  <td className="py-2 pr-4 font-mono">{t.n}</td>
                  <td className="py-2 pr-4 font-mono">
                    {t.minTx1h.toLocaleString()}–{t.maxTx1h.toLocaleString()}
                  </td>
                  <td className="py-2 pr-4 font-mono">{formatS24(t)}</td>
                  <td className="py-2 font-mono">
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
          aria-label="Kaplan-Meier survival curves split by first-hour transaction tercile"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={merged} margin={{ top: 10, right: 16, left: 0, bottom: 12 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
              <XAxis
                dataKey="t"
                type="number"
                domain={[0, 'dataMax']}
                tickFormatter={(v) => `${v}h`}
                stroke="#525252"
                fontSize={12}
              />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                stroke="#525252"
                fontSize={12}
                width={44}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: 'rgba(10, 10, 10, 0.14)',
                  borderRadius: '4px',
                  fontSize: '12px',
                  color: '#0a0a0a',
                  boxShadow: '0 12px 24px -12px rgba(10, 10, 10, 0.16)',
                }}
                formatter={(value, name) => {
                  const pct = typeof value === 'number' ? `${value.toFixed(1)}%` : '—';
                  return [pct, String(name)];
                }}
                labelFormatter={(label) => `Age: ${label} hours`}
              />
              <Legend wrapperStyle={{ fontSize: '12px', color: '#0a0a0a' }} />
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
    </section>
  );
}
