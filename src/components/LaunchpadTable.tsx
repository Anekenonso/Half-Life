'use client';

import Link from 'next/link';
import type { PresetKey } from '@/lib/config';
import type { CompareRow } from '@/lib/stats';
import type { WindowStat } from '@/lib/survival';

interface LaunchpadTableProps {
  rows: CompareRow[];
  selectedLp: string;
  preset: PresetKey;
  windowKey: '24h' | '72h' | '7d';
  onSelectLp: (lp: string) => void;
}

function WindowCell({ stat }: { stat: WindowStat | null }) {
  if (!stat) {
    return <span className="text-xs text-zinc-500">Maturing</span>;
  }
  return (
    <div>
      <span className="font-mono text-sm font-medium text-zinc-100">
        {(stat.s * 100).toFixed(1)}%
      </span>
      <span className="block font-mono text-[11px] text-zinc-400">
        {(stat.lo * 100).toFixed(1)}–{(stat.hi * 100).toFixed(1)}%
      </span>
    </div>
  );
}

export function LaunchpadTable({
  rows,
  selectedLp,
  preset,
  windowKey,
  onSelectLp,
}: LaunchpadTableProps) {
  return (
    <section
      aria-label="Launchpad comparison"
      className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">Launchpad Comparison</h2>
          <p className="text-xs text-zinc-400">
            Select a launchpad to filter the survival curve and survivors list. Windows require &ge; 30 tokens at risk.
          </p>
        </div>
        {selectedLp !== 'all' && (
          <button
            type="button"
            onClick={() => onSelectLp('all')}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-300 hover:border-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            Show all launchpads
          </button>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-800 text-[11px] uppercase tracking-wider text-zinc-400">
              <th scope="col" className="py-2 pr-3 font-medium">Launchpad</th>
              <th scope="col" className="px-3 py-2 font-medium text-right">Followed (n)</th>
              <th scope="col" className="px-3 py-2 font-medium text-right">S(24h)</th>
              <th scope="col" className="px-3 py-2 font-medium text-right">S(72h)</th>
              <th scope="col" className="px-3 py-2 font-medium text-right">S(7d)</th>
              <th scope="col" className="px-3 py-2 font-medium text-right">Graduated</th>
              <th scope="col" className="px-3 py-2 font-medium text-right">Median Life</th>
              <th scope="col" className="py-2 pl-3 font-medium text-right">Share</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {rows.map((row) => {
              const isSelected = selectedLp === row.lp;
              return (
                <tr
                  key={row.lp}
                  className={`transition-colors ${
                    isSelected ? 'bg-emerald-950/30' : 'hover:bg-zinc-900/70'
                  }`}
                >
                  <td className="py-2.5 pr-3">
                    <button
                      type="button"
                      onClick={() => onSelectLp(isSelected ? 'all' : row.lp)}
                      aria-pressed={isSelected}
                      className={`inline-flex items-center gap-2 font-mono text-xs font-medium focus:outline-none focus-visible:underline ${
                        isSelected ? 'text-emerald-400' : 'text-zinc-100 hover:text-emerald-300'
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isSelected ? 'bg-emerald-400' : 'bg-zinc-600'
                        }`}
                        aria-hidden="true"
                      />
                      {row.lp}
                    </button>
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-zinc-200">{row.n}</td>
                  <td className="px-3 py-2.5 text-right">
                    <WindowCell stat={row.s24} />
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <WindowCell stat={row.s72} />
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <WindowCell stat={row.s7d} />
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-zinc-200">
                    {row.n > 0 ? `${row.gradPct.toFixed(1)}%` : '—'}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-zinc-200">
                    {row.medianHours !== null ? `${row.medianHours.toFixed(1)}h` : 'Not reached'}
                  </td>
                  <td className="py-2.5 pl-3 text-right">
                    <Link
                      href={`/share/${encodeURIComponent(row.lp)}/${windowKey}?preset=${preset}`}
                      className="rounded border border-zinc-700 px-2 py-1 text-[11px] text-zinc-300 hover:border-emerald-500 hover:text-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                    >
                      OG Card
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
