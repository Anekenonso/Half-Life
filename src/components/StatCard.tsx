interface StatCardProps {
  label: string;
  value: string;
  subtext: string;
}

export function StatCard({ label, value, subtext }: StatCardProps) {
  return (
    <div className="hl-kv p-3.5 sm:p-4">
      <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#525252]">
        {label}
      </p>
      <p className="hl-num mt-1.5 text-xl font-medium tracking-tight text-[#0a0a0a] sm:text-2xl">
        {value}
      </p>
      <p className="mt-1 text-xs text-[#525252]">{subtext}</p>
    </div>
  );
}
