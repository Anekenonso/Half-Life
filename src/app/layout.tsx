import type { Metadata } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { AttributionFooter } from '@/components/AttributionFooter';
import './globals.css';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  title: 'Half-Life | Solana Launchpad Token Survival Analytics',
  description:
    'Kaplan-Meier survival analytics for Solana launchpad tokens followed from birth, with 95% confidence intervals and wallet survival checks.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100">
        <SiteHeader />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
        <AttributionFooter />
      </body>
    </html>
  );
}
