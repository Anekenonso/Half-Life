'use client';

import type { SurvivorRow, SurvivorSortKey } from '@/lib/stats';
import { formatAgeHours, formatUsd, truncateMint } from '@/lib/format';
import { TokenAvatar } from './TokenAvatar';

interface SurvivorsTableProps {
  items: SurvivorRow[];
  total: number;
  sort: SurvivorSortKey;
  loading?: boolean;
  onSortChange: (sort: SurvivorSortKey) => void;
  onSelectToken: (mint: string) => void;
}

const SORT_OPTIONS: Array<{ key: SurvivorSortKey; label: string }> = [
  { key: 'res', label: 'Reserve' },
  { key: 'vol24', label: '24h Volume' },
  { key: 'age', label: 'Age' },
];

export function SurvivorsTable({
  items,
  total,
  sort,
  loading = false,
  onSortChange,
  onSelectToken,
}: SurvivorsTableProps) {
  return (
    <section
      aria-label="Currently surviving tokens"
      className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">
            Active Survivors <span className="font-mono text-xs text-zinc-400">({total})</span>
          </h2>
          <p className="text-xs text-zinc-400">
            Tokens from the followed cohort still alive under the active rule. Click a row to inspect birth &amp; survival details.
          </p>
        </div>

        <div className="flex items-center gap-1" role="group" aria-label="Sort survivors by">
          <span className="mr-1 text-xs text-zinc-400">Sort:</span>
          {SORT_OPTIONS.map((opt) => {
            const active = sort === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                disabled={loading}
                onClick={() => onSortChange(opt.key)}
                aria-pressed={active}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'border border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 px-4 py-8 text-center text-xs text-zinc-400">
          No surviving tokens match this launchpad and alive rule.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800 text-[11px] uppercase tracking-wider text-zinc-400">
                <th scope="col" className="py-2 pr-3 font-medium">Token</th>
                <th scope="col" className="px-3 py-2 font-medium">Launchpad</th>
                <th scope="col" className="px-3 py-2 font-medium text-right">Age</th>
                <th scope="col" className="px-3 py-2 font-medium text-right">Reserve</th>
                <th scope="col" className="px-3 py-2 font-medium text-right">24h Vol</th>
                <th scope="col" className="px-3 py-2 font-medium text-right">Graduated</th>
                <th scope="col" className="py-2 pl-3 font-medium text-right">Strikes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {items.map((row) => (
                <tr
                  key={row.mint}
                  className="cursor-pointer transition-colors hover:bg-zinc-900/80"
                  onClick={() => onSelectToken(row.mint)}
                >
                  <td className="py-2.5 pr-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectToken(row.mint);
                      }}
                      className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:underline"
                    >
                      <TokenAvatar src={row.img} symbol={row.sym} size="sm" />
                      <div className="min-w-0">
                        <span className="font-medium text-zinc-100">
                          {row.sym ? row.sym : 'Unknown'}
                        </span>
                        <span className="ml-2 font-mono text-[11px] text-zinc-400">
                          {truncateMint(row.mint)}
                        </span>
                      </div>
                    </button>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-zinc-300">{row.dex}</td>
                  <td className="px-3 py-2.5 text-right font-mono text-zinc-200">
                    {formatAgeHours(row.ageHours)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-zinc-200">
                    {formatUsd(row.res)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-zinc-200">
                    {formatUsd(row.vol24)}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    {row.grad !== null ? (
                      <span className="rounded bg-emerald-950/70 px-1.5 py-0.5 text-[11px] font-medium text-emerald-300">
                        Yes
                      </span>
                    ) : (
                      <span className="text-zinc-500">No</span>
                    )}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono text-zinc-300">
                    {row.strikes}/2
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
