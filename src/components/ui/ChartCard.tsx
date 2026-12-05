'use client';

import type { ReactNode } from 'react';
import { Button } from './Button';

interface ChartCardProps {
  title: string;
  subtitle: string;
  ariaLabel: string;
  showTable: boolean;
  onToggleTable: () => void;
  loading?: boolean;
  headerExtra?: ReactNode;
  children: ReactNode;
}

export function ChartCard({
  title,
  subtitle,
  ariaLabel,
  showTable,
  onToggleTable,
  loading = false,
  headerExtra,
  children,
}: ChartCardProps) {
  return (
    <section
      aria-label={ariaLabel}
      aria-busy={loading}
      className={`hl-card p-4 transition-opacity duration-150 sm:p-6 ${
        loading ? 'opacity-70' : 'opacity-100'
      }`}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium text-foreground">{title}</h2>
          <p className="text-xs text-muted">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {headerExtra}
          <Button
            variant="secondary"
            size="sm"
            onClick={onToggleTable}
            aria-pressed={showTable}
          >
            {showTable ? 'Show as chart' : 'Show as table'}
          </Button>
        </div>
      </div>
      {children}
    </section>
  );
}
