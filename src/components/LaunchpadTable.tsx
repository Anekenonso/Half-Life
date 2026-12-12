'use client';

import Link from 'next/link';
import type { PresetKey } from '@/lib/config';
import type { CompareRow } from '@/lib/stats';
import type { WindowStat } from '@/lib/survival';
import { Button, buttonClassName } from './ui/Button';
import { Card, KeyValueCell } from './ui/Card';

interface LaunchpadTableProps {
  rows: CompareRow[];
  selectedLp: string;
  preset: PresetKey;
  windowKey: '24h' | '72h' | '7d';
  loading?: boolean;
  onSelectLp: (lp: string) => void;
}

function WindowCell({ stat }: { stat: WindowStat | null }) {
  if (!stat) {
    return <span className="text-xs text-muted">Under 30 at risk</span>;
  }
  return (
    <div>
      <span className="hl-num text-sm font-medium text-foreground">
        {(stat.s * 100).toFixed(1)}%
      </span>
      <span className="hl-num block text-xs text-muted">
        {(stat.lo * 100).toFixed(1)}–{(stat.hi * 100).toFixed(1)}% · n={stat.n} at risk
      </span>
    </div>
  );
}

export function LaunchpadTable({
  rows,
  selectedLp,
  preset,
  windowKey,
  loading = false,
  onSelectLp,
}: LaunchpadTableProps) {
  return (
    <Card
      aria-label="Launchpad comparison"
      aria-busy={loading}
      className={loading ? 'opacity-70 transition-opacity duration-150' : ''}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-medium text-foreground">Launchpad Comparison</h2>
          <p className="text-xs text-muted">
            Select a launchpad to filter the survival curve and token list. Windows require &ge; 30 tokens at risk; overlapping intervals should not be read as a ranking. Graduation definitions vary by launchpad.
          </p>
        </div>
        {selectedLp !== 'all' && (
          <Button variant="secondary" size="xs" onClick={() => onSelectLp('all')}>
            Show all launchpads
          </Button>
        )}
      </div>

      {/* Mobile responsive cards */}
      <div className="divide-y divide-border-subtle sm:hidden">
        {rows.map((row) => {
          const isSelected = selectedLp === row.lp;
          return (
            <div
              key={row.lp}
              className={`py-3 ${isSelected ? '-mx-2 rounded bg-accent-soft/60 px-2' : ''}`}
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectLp(isSelected ? 'all' : row.lp)}
                  aria-pressed={isSelected}
                  className={`inline-flex items-center gap-2 font-mono text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                    isSelected ? 'text-accent-soft-ink' : 'text-foreground'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isSelected ? 'bg-accent' : 'bg-foreground/25'
                    }`}
                    aria-hidden="true"
                  />
                  {row.lp}
                </button>
                <div className="flex items-center gap-2">
                  <span className="hl-num text-xs text-muted">n = {row.n}</span>
                  <Link
                    href={`/share/${encodeURIComponent(row.lp)}/${windowKey}?preset=${preset}`}
                    className={buttonClassName({ variant: 'secondary', size: 'xs' })}
                  >
                    OG Card
                  </Link>
                </div>
              </div>
              <div className="mt-2.5 grid grid-cols-3 gap-2 text-xs">
                <KeyValueCell label="S(24h)" value={<WindowCell stat={row.s24} />} />
                <KeyValueCell
                  label="Graduated"
                  value={row.n > 0 ? `${row.gradPct.toFixed(1)}%` : '—'}
                />
                <KeyValueCell
                  label="Median"
                  value={row.medianHours !== null ? `${row.medianHours.toFixed(1)}h` : '—'}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[640px] border-collapse text-left text-xs">
          <caption className="sr-only">Launchpad survival comparison</caption>
          <thead>
            <tr className="border-b border-border text-xs text-muted">
              <th scope="col" className="py-2 pr-3 font-medium">Launchpad</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Followed (n)</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">S(24h)</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">S(72h)</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">S(7d)</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Graduated</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Median Life</th>
              <th scope="col" className="py-2 pl-3 text-right font-medium">Share</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {rows.map((row) => {
              const isSelected = selectedLp === row.lp;
              return (
                <tr
                  key={row.lp}
                  className={`transition-colors duration-150 ${
                    isSelected ? 'bg-accent-soft' : 'hover:bg-background'
                  }`}
                >
                  <td className="py-2.5 pr-3">
                    <button
                      type="button"
                      onClick={() => onSelectLp(isSelected ? 'all' : row.lp)}
                      aria-pressed={isSelected}
                      className={`inline-flex items-center gap-2 font-mono text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                        isSelected ? 'text-accent-soft-ink' : 'text-foreground hover:text-accent'
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isSelected ? 'bg-accent' : 'bg-foreground/25'
                        }`}
                        aria-hidden="true"
                      />
                      {row.lp}
                    </button>
                  </td>
                  <td className="hl-num px-3 py-2.5 text-right text-foreground">{row.n}</td>
                  <td className="px-3 py-2.5 text-right">
                    <WindowCell stat={row.s24} />
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <WindowCell stat={row.s72} />
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <WindowCell stat={row.s7d} />
                  </td>
                  <td className="hl-num px-3 py-2.5 text-right text-foreground">
                    {row.n > 0 ? `${row.gradPct.toFixed(1)}%` : '—'}
                  </td>
                  <td className="hl-num px-3 py-2.5 text-right text-foreground">
                    {row.medianHours !== null ? `${row.medianHours.toFixed(1)}h` : 'Not reached'}
                  </td>
                  <td className="py-2.5 pl-3 text-right">
                    <Link
                      href={`/share/${encodeURIComponent(row.lp)}/${windowKey}?preset=${preset}`}
                      className={buttonClassName({
                        variant: 'secondary',
                        size: 'xs',
                        className: 'hover:border-accent hover:text-accent',
                      })}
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
    </Card>
  );
}
