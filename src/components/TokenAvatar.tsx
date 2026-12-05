'use client';

import { useState } from 'react';

interface TokenAvatarProps {
  src: string | null | undefined;
  symbol: string | null | undefined;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-6 w-6 text-[10px]',
  md: 'h-8 w-8 text-xs',
  lg: 'h-10 w-10 text-sm',
};

const SIZE_PX: Record<'sm' | 'md' | 'lg', number> = {
  sm: 24,
  md: 32,
  lg: 40,
};

export function TokenAvatar({ src, symbol, size = 'sm' }: TokenAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const validSrc = src && src !== failedSrc ? src : null;
  const fallbackChar = (symbol?.trim()?.[0] ?? '?').toUpperCase();
  const sizeClass = SIZE_CLASSES[size];
  const sizePx = SIZE_PX[size];

  if (validSrc) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={validSrc}
        alt={symbol ? `${symbol} logo` : 'Token logo'}
        width={sizePx}
        height={sizePx}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(validSrc)}
        className={`${sizeClass} shrink-0 rounded-full border border-black/15 bg-[#eeeeee] object-cover`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full border border-black/15 bg-[#eeeeee] font-mono font-semibold text-[#0a0a0a]`}
    >
      {fallbackChar}
    </span>
  );
}
