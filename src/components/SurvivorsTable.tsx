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
      className="hl-card rounded p-4 sm:p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium text-[#0a0a0a]">
            Active Survivors <span className="font-mono text-xs text-[#525252]">({total})</span>
          </h2>
          <p className="text-xs text-[#525252]">
            Tokens from the followed cohort still alive under the active rule. Click a row to inspect birth &amp; survival details.
          </p>
        </div>

        <div className="flex items-center gap-1" role="group" aria-label="Sort survivors by">
          <span className="mr-1 text-xs text-[#525252]">Sort:</span>
          {SORT_OPTIONS.map((opt) => {
            const active = sort === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                disabled={loading}
                onClick={() => onSortChange(opt.key)}
                aria-pressed={active}
                className={`hl-btn rounded-full px-3 py-1 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6b3a] ${
                  active
                    ? 'bg-[#1f6b3a] text-white'
                    : 'border border-black/15 bg-[#f8f8f8] text-[#0a0a0a] hover:border-black/30 hover:bg-[#eeeeee]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded border border-black/10 bg-[#f8f8f8] px-4 py-8 text-center text-xs text-[#525252]">
          No surviving tokens match this launchpad and alive rule.
        </div>
      ) : (
        <>
          {/* Mobile responsive cards (retains TokenAvatar coin logos) */}
          <div className="divide-y divide-black/[0.08] sm:hidden">
            {items.map((row) => (
              <button
                key={row.mint}
                type="button"
                onClick={() => onSelectToken(row.mint)}
                className="flex w-full flex-col gap-2.5 py-3 text-left transition-colors hover:bg-[#f8f8f8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6b3a]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <TokenAvatar src={row.img} symbol={row.sym} size="md" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#0a0a0a]">
                        {row.sym ? row.sym : 'Unknown'}
                      </p>
                      <p className="truncate font-mono text-[11px] text-[#525252]">
                        {row.dex} · {truncateMint(row.mint)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {row.grad !== null && (
                      <span className="hl-chip">Graduated</span>
                    )}
                    <span className={row.strikes === 0 ? 'hl-chip' : 'hl-chip hl-chip--dead'}>
                      {row.strikes}/2
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="hl-kv px-2.5 py-1.5">
                    <span className="block font-mono text-[10px] text-[#525252]">Reserve</span>
                    <span className="hl-num font-medium text-[#0a0a0a]">{formatUsd(row.res)}</span>
                  </div>
                  <div className="hl-kv px-2.5 py-1.5">
                    <span className="block font-mono text-[10px] text-[#525252]">24h Vol</span>
                    <span className="hl-num font-medium text-[#0a0a0a]">{formatUsd(row.vol24)}</span>
                  </div>
                  <div className="hl-kv px-2.5 py-1.5">
                    <span className="block font-mono text-[10px] text-[#525252]">Age</span>
                    <span className="hl-num font-medium text-[#0a0a0a]">{formatAgeHours(row.ageHours)}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Desktop table (retains TokenAvatar coin logos) */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-black/10 text-[11px] uppercase tracking-wider text-[#525252]">
                <th scope="col" className="py-2 pr-3 font-medium">Token</th>
                <th scope="col" className="px-3 py-2 font-medium">Launchpad</th>
                <th scope="col" className="px-3 py-2 font-medium text-right">Age</th>
                <th scope="col" className="px-3 py-2 font-medium text-right">Reserve</th>
                <th scope="col" className="px-3 py-2 font-medium text-right">24h Vol</th>
                <th scope="col" className="px-3 py-2 font-medium text-right">Graduated</th>
                <th scope="col" className="py-2 pl-3 font-medium text-right">Strikes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.07]">
              {items.map((row) => (
                <tr
                  key={row.mint}
                  className="cursor-pointer transition-colors duration-150 hover:bg-[#f8f8f8]"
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
                        <span className="font-medium text-[#0a0a0a]">
                          {row.sym ? row.sym : 'Unknown'}
                        </span>
                        <span className="ml-2 font-mono text-[11px] text-[#525252]">
                          {truncateMint(row.mint)}
                        </span>
                      </div>
                    </button>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[#525252]">{row.dex}</td>
                  <td className="px-3 py-2.5 text-right font-mono text-[#0a0a0a]">
                    {formatAgeHours(row.ageHours)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-[#0a0a0a]">
                    {formatUsd(row.res)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-[#0a0a0a]">
                    {formatUsd(row.vol24)}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    {row.grad !== null ? (
                      <span className="rounded bg-[#e8f3ec] px-1.5 py-0.5 text-[11px] font-medium text-[#14532d]">
                        Yes
                      </span>
                    ) : (
                      <span className="text-[#737373]">No</span>
                    )}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono text-[#525252]">
                    {row.strikes}/2
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </section>
  );
}
