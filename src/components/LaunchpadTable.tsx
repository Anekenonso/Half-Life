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
    return <span className="text-xs text-[#737373]">Maturing</span>;
  }
  return (
    <div>
      <span className="font-mono text-sm font-medium text-[#0a0a0a]">
        {(stat.s * 100).toFixed(1)}%
      </span>
      <span className="block font-mono text-[11px] text-[#525252]">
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
      className="hl-card rounded p-4 sm:p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-medium text-[#0a0a0a]">Launchpad Comparison</h2>
          <p className="text-xs text-[#525252]">
            Select a launchpad to filter the survival curve and survivors list. Windows require &ge; 30 tokens at risk.
          </p>
        </div>
        {selectedLp !== 'all' && (
          <button
            type="button"
            onClick={() => onSelectLp('all')}
            className="hl-btn rounded-full border border-black/15 bg-[#f8f8f8] px-3 py-1 text-xs font-medium text-[#0a0a0a] hover:border-black/30 hover:bg-[#eeeeee] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6b3a]"
          >
            Show all launchpads
          </button>
        )}
      </div>

      {/* Mobile responsive cards */}
      <div className="divide-y divide-black/[0.08] sm:hidden">
        {rows.map((row) => {
          const isSelected = selectedLp === row.lp;
          return (
            <div
              key={row.lp}
              className={`py-3 ${isSelected ? 'bg-[#e8f3ec]/60 -mx-2 px-2 rounded' : ''}`}
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectLp(isSelected ? 'all' : row.lp)}
                  aria-pressed={isSelected}
                  className={`inline-flex items-center gap-2 font-mono text-xs font-medium ${
                    isSelected ? 'text-[#14532d]' : 'text-[#0a0a0a]'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isSelected ? 'bg-[#1f6b3a]' : 'bg-black/25'
                    }`}
                    aria-hidden="true"
                  />
                  {row.lp}
                </button>
                <div className="flex items-center gap-2">
                  <span className="hl-num text-xs text-[#525252]">n = {row.n}</span>
                  <Link
                    href={`/share/${encodeURIComponent(row.lp)}/${windowKey}?preset=${preset}`}
                    className="hl-btn inline-flex items-center rounded-full border border-black/15 bg-[#f8f8f8] px-2.5 py-0.5 text-[11px] font-medium text-[#0a0a0a]"
                  >
                    OG Card
                  </Link>
                </div>
              </div>
              <div className="mt-2.5 grid grid-cols-3 gap-2 text-xs">
                <div className="hl-kv px-2.5 py-1.5">
                  <span className="block font-mono text-[10px] text-[#525252]">S(24h)</span>
                  <WindowCell stat={row.s24} />
                </div>
                <div className="hl-kv px-2.5 py-1.5">
                  <span className="block font-mono text-[10px] text-[#525252]">Graduated</span>
                  <span className="hl-num text-xs font-medium text-[#0a0a0a]">
                    {row.n > 0 ? `${row.gradPct.toFixed(1)}%` : '—'}
                  </span>
                </div>
                <div className="hl-kv px-2.5 py-1.5">
                  <span className="block font-mono text-[10px] text-[#525252]">Median</span>
                  <span className="hl-num text-xs font-medium text-[#0a0a0a]">
                    {row.medianHours !== null ? `${row.medianHours.toFixed(1)}h` : '—'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[640px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-black/10 text-[11px] uppercase tracking-wider text-[#525252]">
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
          <tbody className="divide-y divide-black/[0.07]">
            {rows.map((row) => {
              const isSelected = selectedLp === row.lp;
              return (
                <tr
                  key={row.lp}
                  className={`transition-colors duration-150 ${
                    isSelected ? 'bg-[#e8f3ec]' : 'hover:bg-[#f8f8f8]'
                  }`}
                >
                  <td className="py-2.5 pr-3">
                    <button
                      type="button"
                      onClick={() => onSelectLp(isSelected ? 'all' : row.lp)}
                      aria-pressed={isSelected}
                      className={`inline-flex items-center gap-2 font-mono text-xs font-medium focus:outline-none focus-visible:underline ${
                        isSelected ? 'text-[#14532d]' : 'text-[#0a0a0a] hover:text-[#1f6b3a]'
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isSelected ? 'bg-[#1f6b3a]' : 'bg-black/25'
                        }`}
                        aria-hidden="true"
                      />
                      {row.lp}
                    </button>
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-[#0a0a0a]">{row.n}</td>
                  <td className="px-3 py-2.5 text-right">
                    <WindowCell stat={row.s24} />
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <WindowCell stat={row.s72} />
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <WindowCell stat={row.s7d} />
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-[#0a0a0a]">
                    {row.n > 0 ? `${row.gradPct.toFixed(1)}%` : '—'}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-[#0a0a0a]">
                    {row.medianHours !== null ? `${row.medianHours.toFixed(1)}h` : 'Not reached'}
                  </td>
                  <td className="py-2.5 pl-3 text-right">
                    <Link
                      href={`/share/${encodeURIComponent(row.lp)}/${windowKey}?preset=${preset}`}
                      className="hl-btn inline-flex items-center rounded-full border border-black/15 bg-[#f8f8f8] px-2.5 py-1 text-[11px] font-medium text-[#0a0a0a] hover:border-[#1f6b3a] hover:text-[#1f6b3a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6b3a]"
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
