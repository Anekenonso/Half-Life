import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import { AttributionFooter } from '@/components/AttributionFooter';
import '../globals.css';

export const metadata = {
  title: 'Terms | Half-Life',
  description:
    'Terms for Half-Life, a read-only survival analytics tool for Solana launchpad tokens.',
};

export default function TermsPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
    <article className="mx-auto max-w-2xl space-y-5">
      <header className="space-y-2 border-b border-border pb-5">
        <p className="font-mono text-xs text-accent">Half-Life</p>
        <h1 className="text-3xl font-medium leading-snug tracking-tight text-foreground">
          Terms
        </h1>
        <p className="text-xs text-muted">Last updated 12 December 2026.</p>
      </header>

      <section className="space-y-3 text-sm leading-relaxed text-muted">
        <p>
          Half-Life provides descriptive survival analytics for Solana
          launchpad tokens, based on sampled cohorts and the alive rules
          documented on the{' '}
          <Link href="/methodology" className="text-accent underline underline-offset-2">
            methodology page
          </Link>
          . Estimates carry uncertainty, depend on the alive rule chosen, and
          describe past cohorts — they are not predictions for any individual
          token.
        </p>
        <p>
          Nothing here is financial advice, an offer, or a recommendation to
          buy or sell any token. Do your own research before making any
          financial decision.
        </p>
        <p>
          The service is provided as-is, without warranty. Data may be delayed,
          incomplete, or unavailable, and figures may change as new hourly
          checks land.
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
