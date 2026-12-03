import Link from 'next/link';

export default function WalletPlaceholderPage() {
  return (
    <div className="mx-auto max-w-xl space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
      <h1 className="text-xl font-semibold text-zinc-100">Wallet Survival Check</h1>
      <p className="text-sm text-zinc-400">
        Read-only Solana wallet holdings and conditional 24-hour survival odds are scheduled for Phase 3.
      </p>
      <Link href="/" className="inline-block text-xs font-medium text-emerald-400 hover:underline">
        Back to Dashboard
      </Link>
    </div>
  );
}
