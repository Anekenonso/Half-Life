import Link from 'next/link';

export function SiteHeader() {
  return (
    <header className="border-b border-zinc-800 bg-zinc-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold tracking-tight text-zinc-100">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" aria-hidden="true" />
          <span>Half-Life</span>
          <span className="hidden text-xs font-normal text-zinc-400 sm:inline">
            Solana Launchpad Survival
          </span>
        </Link>
        <nav aria-label="Main navigation" className="flex items-center gap-4 text-sm">
          <Link href="/" className="text-zinc-300 hover:text-emerald-400 focus:outline-none focus-visible:underline">
            Dashboard
          </Link>
          <Link href="/wallet" className="text-zinc-300 hover:text-emerald-400 focus:outline-none focus-visible:underline">
            Wallet Check
          </Link>
          <Link href="/methodology" className="text-zinc-300 hover:text-emerald-400 focus:outline-none focus-visible:underline">
            Methodology
          </Link>
        </nav>
      </div>
    </header>
  );
}
