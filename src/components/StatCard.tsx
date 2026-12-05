interface StatCardProps {
  label: string;
  value: string;
  subtext: string;
}

export function StatCard({ label, value, subtext }: StatCardProps) {
  return (
    <div className="hl-kv p-3.5 sm:p-4">
      <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted">
        {label}
      </p>
      <p className="hl-num mt-1.5 text-xl font-medium tracking-tight text-foreground sm:text-2xl">
        {value}
      </p>
      <p className="mt-1 text-xs text-muted">{subtext}</p>
    </div>
  );
}
