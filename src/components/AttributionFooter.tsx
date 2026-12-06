import Link from 'next/link';

export function AttributionFooter() {
  return (
    <footer className="mt-auto border-t border-black/10 bg-[#eeeeee] py-6 text-xs text-[#525252]">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          <a
            href="https://www.coingecko.com/en/api/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[#0a0a0a] underline decoration-black/25 underline-offset-4 transition-colors duration-150 hover:text-[#1f6b3a] hover:decoration-[#1f6b3a]"
          >
            Powered by CoinGecko API
          </a>
          <Link
            href="/methodology"
            className="text-[#0a0a0a] underline decoration-black/25 underline-offset-4 transition-colors duration-150 hover:text-[#1f6b3a] hover:decoration-[#1f6b3a]"
          >
            Methodology &amp; Limits
          </Link>
          <a
            href="https://github.com/Anekenonso/Half-Life"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#525252] transition-colors duration-150 hover:text-[#0a0a0a]"
          >
            Source
          </a>
        </div>
        <p className="text-[#525252]">
          Descriptive survival analytics only. Not financial advice.
        </p>
      </div>
    </footer>
  );
}
