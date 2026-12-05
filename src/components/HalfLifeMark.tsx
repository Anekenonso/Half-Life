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
        d="M5 7h4v4h4v4h3v2h3"
        stroke="#22c55e"
        strokeWidth="2"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <circle cx="5" cy="7" r="1.4" fill="#f8f8f8" />
    </svg>
  );
}
