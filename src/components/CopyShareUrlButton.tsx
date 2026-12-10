'use client';

import { useState } from 'react';

export function CopyShareUrlButton() {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setFailed(false);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable (insecure context)
      setFailed(true);
      setTimeout(() => setFailed(false), 1800);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleCopy}
        className="hl-btn rounded-full bg-accent px-4 py-2 text-xs font-medium text-accent-ink hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {copied ? 'Link Copied' : failed ? 'Copy failed' : 'Copy Share Link'}
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? 'Link copied to clipboard' : failed ? 'Copy failed' : ''}
      </span>
    </>
  );
}
