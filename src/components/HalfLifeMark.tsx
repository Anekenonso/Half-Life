export function HalfLifeMark({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="24" height="24" rx="4" fill="#0a0a0a" />
      <path
        d="M6 17V11M10 17V8M14 17V5"
        stroke="#22c55e"
        strokeWidth={3}
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <circle cx="6" cy="17" r="1.6" fill="#f8f8f8" />
    </svg>
  );
}
