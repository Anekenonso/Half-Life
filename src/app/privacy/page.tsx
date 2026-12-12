import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import { AttributionFooter } from '@/components/AttributionFooter';
import '../globals.css';

export const metadata = {
  title: 'Privacy Policy | Half-Life',
  description:
    'Privacy policy for Half-Life, a read-only survival analytics tool for Solana launchpad tokens.',
};

export default function PrivacyPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
    <article className="mx-auto max-w-2xl space-y-5">
      <header className="space-y-2 border-b border-border pb-5">
        <p className="font-mono text-xs text-accent">Half-Life</p>
        <h1 className="text-3xl font-medium leading-snug tracking-tight text-foreground">
          Privacy Policy
        </h1>
        <p className="text-xs text-muted">Last updated 12 December 2026.</p>
      </header>

      <section className="space-y-3 text-sm leading-relaxed text-muted">
        <p>
          Half-Life is a read-only analytics tool. It never asks you to sign a
          transaction, approve a spend, or share a private key or seed phrase.
        </p>
        <p>
          Token and pool data comes from the CoinGecko on-chain API. Wallet
          holdings are read from public Solana RPC data: when you paste a
          wallet address or connect a wallet, that public address is sent to
          our server only so it can look up the wallet&apos;s SPL Token and
          Token-2022 holdings and grade them. We do not create accounts and
          we do not store wallet addresses after the check completes.
        </p>
        <p>
          We do not collect personal data, sell data, or use your wallet
          address for advertising. Standard hosting logs (such as IP address
          and request time) may be kept briefly by our hosting provider for
          security and reliability.
        </p>
        <p>
          Questions about this policy can be raised through the project&apos;s{' '}
          <a
            href="https://github.com/Anekenonso/Half-Life"
            target="_blank"
            rel="noreferrer"
            className="text-accent underline underline-offset-2"
          >
            GitHub repository
          </a>
          .
        </p>
      </section>

      <p className="text-sm">
        <Link href="/" className="text-accent underline underline-offset-2">
          &larr; Back to Half-Life
        </Link>
      </p>
    </article>
      </main>
      <AttributionFooter />
    </div>
  );
}
