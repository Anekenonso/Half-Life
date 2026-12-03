import Link from 'next/link';

export function AttributionFooter() {
  return (
    <footer className="mt-auto border-t border-zinc-800 bg-zinc-950 py-6 text-xs text-zinc-400">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <a
            href="https://www.coingecko.com/en/api"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-zinc-200 underline decoration-zinc-600 underline-offset-4 hover:text-emerald-400"
          >
            Data by CoinGecko API
          </a>
          <Link
            href="/methodology"
            className="text-zinc-300 underline decoration-zinc-700 underline-offset-4 hover:text-emerald-400"
          >
            Methodology &amp; Limits
          </Link>
          <a
            href="https://github.com/Anekenonso/Half-Life"
            target="_blank"
            rel="noopener noreferrer"
            className="text-zinc-400 hover:text-zinc-200"
          >
            Source
          </a>
        </div>
        <p className="text-zinc-400">
          Descriptive survival analytics only. Not financial advice.
        </p>
      </div>
    </footer>
  );
}
