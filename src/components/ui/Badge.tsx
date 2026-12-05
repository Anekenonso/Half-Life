import type { ReactNode } from 'react';

export type BadgeVariant = 'success' | 'danger' | 'warning' | 'neutral';

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  success: 'border-accent/25 bg-accent-soft text-accent-soft-ink',
  danger: 'border-danger-border bg-danger-soft text-danger',
  warning: 'border-warning-border bg-warning-soft text-warning',
  neutral: 'border-border bg-surface text-muted',
};

interface BadgeProps {
  variant?: BadgeVariant;
  mono?: boolean;
  className?: string;
  children: ReactNode;
}

export function Badge({
  variant = 'neutral',
  mono = false,
  className = '',
  children,
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded border px-2 py-0.5 text-[11px] font-medium ${
        mono ? 'font-mono tabular-nums' : ''
      } ${BADGE_CLASSES[variant]} ${className}`.trim()}
    >
      {children}
    </span>
  );
}
