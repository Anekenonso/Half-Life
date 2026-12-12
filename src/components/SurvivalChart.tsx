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
import { Badge } from './ui/Badge';
import { Card } from './ui/Card';
import { ChartCard } from './ui/ChartCard';

interface SurvivalChartProps {
  curve: KMPoint[];
  medianHours: number | null;
  truncatedAt: number | null;
  n: number;
  loading?: boolean;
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

export function SurvivalChart({
  curve,
  medianHours,
  truncatedAt,
  n,
  loading = false,
}: SurvivalChartProps) {
  const [showTable, setShowTable] = useState(false);

  if (n === 0) {
    return (
      <Card className="p-6 text-center">
        <p className="text-sm font-medium text-foreground">No tokens in this cohort yet</p>
        <p className="mt-1 text-xs text-muted">
          The hourly collector adds fresh launchpad tokens as they are created.
        </p>
      </Card>
    );
  }

  if (curve.length === 0) {
    return (
      <Card className="p-6" aria-busy={loading}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-foreground">Kaplan-Meier Survival Curve</h2>
          <Badge variant="success" mono>
            n = {n}
          </Badge>
        </div>
        <p className="mt-4 text-sm text-foreground">
          Cohort still maturing: no death events have occurred while at least 30 tokens are at risk.
        </p>
        <p className="mt-1 text-xs text-muted">
          Half-Life only plots survival estimates when at least 30 tokens remain at risk, and always shows the 95% confidence band.
        </p>
      </Card>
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
    <ChartCard
      title="Kaplan-Meier Survival Curve (95% Confidence Band)"
      subtitle="Step curve with Greenwood 95% intervals; truncated when fewer than 30 tokens remain at risk."
      ariaLabel="Kaplan-Meier survival curve with 95 percent confidence interval"
      showTable={showTable}
      onToggleTable={() => setShowTable((prev) => !prev)}
      loading={loading}
    >
      {showTable ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-foreground">
            <caption className="sr-only">Kaplan-Meier curve data</caption>
            <thead className="border-b border-border text-muted">
              <tr>
                <th scope="col" className="py-2 pr-4 font-medium">Hours</th>
                <th scope="col" className="py-2 pr-4 font-medium">Survival S(t)</th>
                <th scope="col" className="py-2 pr-4 font-medium">95% CI</th>
                <th scope="col" className="py-2 pr-4 font-medium">At risk</th>
                <th scope="col" className="py-2 font-medium">Deaths</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {rows.map((r) => (
                <tr key={r.t}>
                  <td className="hl-num py-2 pr-4">{r.t}h</td>
                  <td className="hl-num py-2 pr-4">{r.sPct.toFixed(1)}%</td>
                  <td className="hl-num py-2 pr-4">
                    {r.loPct.toFixed(1)}% – {r.hiPct.toFixed(1)}%
                  </td>
                  <td className="hl-num py-2 pr-4">{r.atRisk}</td>
                  <td className="hl-num py-2">{r.deaths}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-60 w-full sm:h-80" role="img" aria-label={`Kaplan-Meier survival curve for ${n} tokens, with median and truncation markers`}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={rows} margin={{ top: 10, right: 16, left: 0, bottom: 16 }}>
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
                fill="var(--accent)"
                fillOpacity={0.14}
                isAnimationActive={false}
              />
              <Line
                type="stepAfter"
                dataKey="sPct"
                stroke="var(--accent)"
                strokeWidth={2.25}
                dot={false}
                isAnimationActive={false}
              />
              {medianHours !== null && (truncatedAt === null || medianHours <= truncatedAt) && (
                <ReferenceLine
                  x={medianHours}
                  stroke="var(--warning)"
                  strokeDasharray="4 4"
                  label={{
                    value: `Median ${medianHours.toFixed(1)}h`,
                    fill: 'var(--warning)',
                    fontSize: 11,
                    position: 'insideTopLeft',
                  }}
                />
              )}
              {truncatedAt !== null && truncatedAt > 0 && (
                <ReferenceLine
                  x={truncatedAt}
                  stroke="var(--muted)"
                  strokeDasharray="2 2"
                  label={{
                    value: 'n < 30',
                    fill: 'var(--muted)',
                    fontSize: 11,
                    position: 'insideTopRight',
                  }}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}
