'use client';

import type { SurvivorRow, SurvivorSortKey } from '@/lib/stats';
import { displaySymbol, formatAgeHours, formatUsd, truncateMint } from '@/lib/format';
import { TokenAvatar } from './TokenAvatar';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { Card, EmptyState, KeyValueCell } from './ui/Card';
import { SegmentedControl } from './ui/SegmentedControl';

interface SurvivorsTableProps {
  items: SurvivorRow[];
  total: number;
  limit: number;
  offset: number;
  sort: SurvivorSortKey;
  query: string;
  loading?: boolean;
  onQueryChange: (query: string) => void;
  onSortChange: (sort: SurvivorSortKey) => void;
  onPageChange: (nextOffset: number) => void;
  onSelectToken: (mint: string) => void;
}

const SORT_OPTIONS: Array<{ key: SurvivorSortKey; label: string }> = [
  { key: 'newest', label: 'Newest' },
 { key: 'res', label: 'Reserve' },
  { key: 'vol24', label: '24h Volume' },
  { key: 'age', label: 'Age' },
];

export function SurvivorsTable({
  items,
  total,
  limit,
  offset,
  sort,
  query,
  loading = false,
  onQueryChange,
  onSortChange,
  onPageChange,
  onSelectToken,
}: SurvivorsTableProps) {
  const filteredItems = items;

  return (
    <Card
      aria-label="Currently surviving tokens"
      aria-busy={loading}
      className={loading ? 'opacity-70 transition-opacity duration-150' : ''}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium text-foreground">
            Not yet confirmed dead{' '}
            <span className="hl-num text-xs text-muted">
              ({total.toLocaleString()})
            </span>
          </h2>
          <p className="text-xs text-muted">
            Followed tokens not yet confirmed dead under the active rule. Alive means the latest check met the rule; at-risk and unchecked tokens are labelled. Select a row to inspect.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <label htmlFor="survivors-search" className="sr-only">
              Filter survivors by symbol, mint, or launchpad
            </label>
            <input
              id="survivors-search"
              name="survivors-search"
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Filter symbol or mint…"
              className="w-44 rounded-full border border-border-strong bg-background px-3 py-1 font-mono text-xs text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-52"
            />
          </div>
          <SegmentedControl
            label="Sort"
            showLabel
            options={SORT_OPTIONS}
            value={sort}
            onChange={onSortChange}
            disabled={loading}
            size="xs"
          />
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState description="No surviving tokens match this launchpad and alive rule." />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          description={`No surviving tokens match "${query.trim()}".`}
          action={
            <Button variant="secondary" size="xs" onClick={() => onQueryChange('')}>
              Clear filter
            </Button>
          }
        />
      ) : (
        <>
          {/* Mobile responsive cards */}
          <div className="divide-y divide-border-subtle sm:hidden">
            {filteredItems.map((row) => (
              <button
                key={row.mint}
                type="button"
                onClick={() => onSelectToken(row.mint)}
                className="flex w-full flex-col gap-2.5 py-3 text-left transition-colors hover:bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <TokenAvatar src={row.img} symbol={row.sym} size="md" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {displaySymbol(row.sym) ?? 'Unknown'}
                      </p>
                      <p className="truncate font-mono text-xs text-muted">
                        {row.dex} · {truncateMint(row.mint)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {row.grad !== null && <Badge variant="success">Graduated</Badge>}
                    <Badge
                      variant={row.status === 'alive' ? 'success' : 'danger'}
                      mono
                    >
                      {row.status === 'alive'
                        ? 'Alive'
                        : row.status === 'unchecked'
                          ? 'Unchecked'
                          : `At risk ${row.strikes}/2`}
                    </Badge>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <KeyValueCell label="Reserve" value={formatUsd(row.res)} />
                  <KeyValueCell label="24h Vol" value={formatUsd(row.vol24)} />
                  <KeyValueCell label="Age" value={formatAgeHours(row.ageHours)} />
                </div>
              </button>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <caption className="sr-only">Survivor tokens</caption>
              <thead>
                <tr className="border-b border-border text-xs text-muted">
                  <th scope="col" className="py-2 pr-3 font-medium">Token</th>
                  <th scope="col" className="px-3 py-2 font-medium">Launchpad</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Age</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Reserve</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">24h Vol</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Graduated</th>
                  <th scope="col" className="py-2 pl-3 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filteredItems.map((row) => (
                  <tr
                    key={row.mint}
                    className="cursor-pointer transition-colors duration-150 hover:bg-background"
                    onClick={() => onSelectToken(row.mint)}
                  >
                    <td className="py-2.5 pr-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectToken(row.mint);
                        }}
                        className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      >
                        <TokenAvatar src={row.img} symbol={row.sym} size="sm" />
                        <div className="min-w-0">
                          <span className="font-medium text-foreground">
                            {displaySymbol(row.sym) ?? 'Unknown'}
                          </span>
                          <span className="ml-2 font-mono text-xs text-muted">
                            {truncateMint(row.mint)}
                          </span>
                        </div>
                      </button>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-muted">{row.dex}</td>
                    <td className="hl-num px-3 py-2.5 text-right text-foreground">
                      {formatAgeHours(row.ageHours)}
                    </td>
                    <td className="hl-num px-3 py-2.5 text-right text-foreground">
                      {formatUsd(row.res)}
                    </td>
                    <td className="hl-num px-3 py-2.5 text-right text-foreground">
                      {formatUsd(row.vol24)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {row.grad !== null ? (
                        <Badge variant="success">Yes</Badge>
                      ) : (
                        <span className="text-muted">No</span>
                      )}
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      <Badge variant={row.status === 'alive' ? 'success' : 'danger'} mono>
                        {row.status === 'alive'
                          ? 'Alive'
                          : row.status === 'unchecked'
                            ? 'Unchecked'
                            : `At risk ${row.strikes}/2`}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {(total > limit || query.trim()) && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3 text-xs text-muted">
              <span className="hl-num">
                {query.trim()
                  ? `Showing ${filteredItems.length} of ${total.toLocaleString()} matching`
                  : `Showing ${offset + 1}–${Math.min(offset + items.length, total)} of ${total}`}
              </span>
              {!query.trim() && total > limit && (
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="xs"
                    disabled={loading || offset <= 0}
                    onClick={() => onPageChange(Math.max(0, offset - limit))}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    size="xs"
                    disabled={loading || offset + items.length >= total}
                    onClick={() => onPageChange(offset + limit)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </Card>
  );
}
