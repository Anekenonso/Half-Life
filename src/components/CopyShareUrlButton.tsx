'use client';

import { useState } from 'react';

export function CopyShareUrlButton() {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="hl-btn rounded-full bg-[#1f6b3a] px-4 py-2 text-xs font-medium text-white hover:bg-[#18572e] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6b3a]"
    >
      {copied ? 'Link Copied' : 'Copy Share Link'}
    </button>
  );
}
