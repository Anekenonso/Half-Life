'use client';

import { useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { KMPoint } from '@/lib/survival';

interface SurvivalChartProps {
  curve: KMPoint[];
  medianHours: number | null;
  truncatedAt: number | null;
  n: number;
}

interface ChartRow {
  t: number;
  sPct: number;
  band: [number, number];
  loPct: number;
  hiPct: number;
  atRisk: number;
  deaths: number;
}

export function SurvivalChart({ curve, medianHours, truncatedAt, n }: SurvivalChartProps) {
  const [showTable, setShowTable] = useState(false);

  if (n === 0) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 text-center">
        <p className="text-sm font-medium text-zinc-200">No tokens in this cohort yet</p>
        <p className="mt-1 text-xs text-zinc-400">
          The hourly collector adds fresh launchpad tokens as they are created.
        </p>
      </div>
    );
  }

  if (curve.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-zinc-100">Kaplan-Meier Survival Curve</h2>
          <span className="rounded-full border border-zinc-700 bg-zinc-800 px-2.5 py-0.5 text-xs text-zinc-300">
            n = {n}
          </span>
        </div>
        <p className="mt-4 text-sm text-zinc-300">
          Cohort still maturing: no death events have occurred while at least 30 tokens are at risk.
        </p>
        <p className="mt-1 text-xs text-zinc-400">
          Half-Life only plots survival estimates when at least 30 tokens remain at risk, and always shows the 95% confidence band.
        </p>
      </div>
    );
  }

  const rows: ChartRow[] = [
    {
      t: 0,
      sPct: 100,
      band: [100, 100],
      loPct: 100,
      hiPct: 100,
      atRisk: n,
      deaths: 0,
    },
    ...curve.map((pt) => {
      const sPct = Number((pt.s * 100).toFixed(1));
      const loPct = Number((pt.lo * 100).toFixed(1));
      const hiPct = Number((pt.hi * 100).toFixed(1));
      return {
        t: Number(pt.t.toFixed(2)),
        sPct,
        band: [loPct, hiPct] as [number, number],
        loPct,
        hiPct,
        atRisk: pt.atRisk,
        deaths: pt.deaths,
      };
    }),
  ];

  return (
    <section
      aria-label="Kaplan-Meier survival curve with 95 percent confidence interval"
      className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">
            Kaplan-Meier Survival Curve (95% Confidence Band)
          </h2>
          <p className="text-xs text-zinc-400">
            Step curve with Greenwood 95% intervals; truncated when fewer than 30 tokens remain at risk.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowTable((prev) => !prev)}
          aria-pressed={showTable}
          className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          {showTable ? 'Show as chart' : 'Show as table'}
        </button>
      </div>

      {showTable ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-zinc-300">
            <thead className="border-b border-zinc-800 text-zinc-400">
              <tr>
                <th className="py-2 pr-4 font-medium">Hours</th>
                <th className="py-2 pr-4 font-medium">Survival S(t)</th>
                <th className="py-2 pr-4 font-medium">95% CI</th>
                <th className="py-2 pr-4 font-medium">At risk</th>
                <th className="py-2 font-medium">Deaths</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {rows.map((r) => (
                <tr key={r.t}>
                  <td className="py-2 pr-4 font-mono">{r.t}h</td>
                  <td className="py-2 pr-4 font-mono">{r.sPct.toFixed(1)}%</td>
                  <td className="py-2 pr-4 font-mono">
                    {r.loPct.toFixed(1)}% – {r.hiPct.toFixed(1)}%
                  </td>
                  <td className="py-2 pr-4 font-mono">{r.atRisk}</td>
                  <td className="py-2 font-mono">{r.deaths}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-72 w-full sm:h-80" role="img" aria-label={`Survival curve for ${n} tokens`}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={rows} margin={{ top: 10, right: 16, left: 0, bottom: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis
                dataKey="t"
                type="number"
                domain={[0, 'dataMax']}
                tickFormatter={(v) => `${v}h`}
                stroke="#a1a1aa"
                fontSize={12}
              />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                stroke="#a1a1aa"
                fontSize={12}
                width={44}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#18181b',
                  borderColor: '#3f3f46',
                  borderRadius: '0.5rem',
                  fontSize: '12px',
                  color: '#f4f4f5',
                }}
                formatter={(_value, _name, item) => {
                  const row = item?.payload as ChartRow | undefined;
                  if (!row) return ['', ''];
                  return [
                    `${row.sPct}% (95% CI ${row.loPct}%–${row.hiPct}%, at risk ${row.atRisk})`,
                    'Alive',
                  ];
                }}
                labelFormatter={(label) => `Age: ${label} hours`}
              />
              <Area
                type="stepAfter"
                dataKey="band"
                stroke="none"
                fill="#10b981"
                fillOpacity={0.18}
                isAnimationActive={false}
              />
              <Line
                type="stepAfter"
                dataKey="sPct"
                stroke="#10b981"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              {medianHours !== null && (truncatedAt === null || medianHours <= truncatedAt) && (
                <ReferenceLine
                  x={medianHours}
                  stroke="#eab308"
                  strokeDasharray="4 4"
                  label={{
                    value: `Median ${medianHours.toFixed(1)}h`,
                    fill: '#eab308',
                    fontSize: 11,
                    position: 'top',
                  }}
                />
              )}
              {truncatedAt !== null && truncatedAt > 0 && (
                <ReferenceLine
                  x={truncatedAt}
                  stroke="#71717a"
                  strokeDasharray="2 2"
                  label={{
                    value: 'n < 30',
                    fill: '#a1a1aa',
                    fontSize: 11,
                    position: 'insideTopRight',
                  }}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
