import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section';
  'aria-label'?: string;
  'aria-busy'?: boolean;
}

export function Card({
  children,
  className = '',
  as: Component = 'section',
  ...props
}: CardProps) {
  return (
    <Component className={`hl-card p-4 sm:p-5 ${className}`.trim()} {...props}>
      {children}
    </Component>
  );
}

interface KeyValueCellProps {
  label: string;
  value: ReactNode;
  className?: string;
}

export function KeyValueCell({ label, value, className = '' }: KeyValueCellProps) {
  return (
    <div className={`hl-kv px-2.5 py-1.5 ${className}`.trim()}>
      <span className="block font-mono text-[10px] uppercase tracking-wider text-muted">
        {label}
      </span>
      <div className="hl-num mt-0.5 text-xs font-medium text-foreground">{value}</div>
    </div>
  );
}

interface EmptyStateProps {
  title?: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded border border-border bg-background px-4 py-8 text-center">
      {title && <p className="text-sm font-medium text-foreground">{title}</p>}
      <p className={`${title ? 'mt-1' : ''} text-xs text-muted`}>{description}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

interface StatusBannerProps {
  tone: 'warning' | 'danger' | 'info';
  children: ReactNode;
}

const BANNER_CLASSES: Record<StatusBannerProps['tone'], string> = {
  warning: 'border-warning-border bg-warning-soft text-warning',
  danger: 'border-danger-border bg-danger-soft text-danger',
  info: 'border-accent/25 bg-accent-soft text-accent-soft-ink',
};

export function StatusBanner({ tone, children }: StatusBannerProps) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={`rounded border px-4 py-2.5 text-xs ${BANNER_CLASSES[tone]}`}
    >
      {children}
    </div>
  );
}
