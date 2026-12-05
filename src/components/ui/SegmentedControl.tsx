'use client';

export interface SegmentedOption<T extends string> {
  key: T;
  label: string;
  title?: string;
  muted?: boolean;
}

interface SegmentedControlProps<T extends string> {
  label: string;
  showLabel?: boolean;
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  activeTone?: 'accent' | 'dark';
  mono?: boolean;
  size?: 'xs' | 'sm';
}

export function SegmentedControl<T extends string>({
  label,
  showLabel = false,
  options,
  value,
  onChange,
  disabled = false,
  activeTone = 'accent',
  mono = false,
  size = 'sm',
}: SegmentedControlProps<T>) {
  const activeClass =
    activeTone === 'dark' ? 'bg-foreground text-card' : 'bg-accent text-accent-ink';
  const sizeClass = size === 'xs' ? 'px-3 py-1 text-xs' : 'px-3.5 py-1.5 text-xs';

  return (
    <div className="flex flex-wrap items-center gap-1" role="group" aria-label={label}>
      {showLabel && (
        <span className="mr-1 font-mono text-[11px] uppercase tracking-wider text-muted">
          {label}:
        </span>
      )}
      {options.map((opt) => {
        const active = value === opt.key;
        return (
          <button
            key={opt.key}
            type="button"
            disabled={disabled}
            onClick={() => onChange(opt.key)}
            aria-pressed={active}
            title={opt.title}
            className={`hl-btn rounded-full font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${sizeClass} ${
              mono ? 'font-mono' : ''
            } ${
              active
                ? activeClass
                : opt.muted
                  ? 'border border-border bg-background text-muted hover:text-foreground'
                  : 'border border-border-strong bg-background text-foreground hover:border-foreground/30 hover:bg-surface'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
