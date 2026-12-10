import type { Metadata, Viewport } from 'next';

const DEFAULT_SITE_URL = 'https://halflife-protocol.vercel.app';
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || DEFAULT_SITE_URL;

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#f8f8f8',
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Half-Life: Solana launchpad token survival analytics',
  description:
    'Kaplan Meier survival curves with 95% confidence intervals, early signal stratification, and read only wallet checks for Solana launchpad tokens.',
  openGraph: {
    type: 'website',
    title: 'Half-Life: Solana launchpad token survival analytics',
    description:
      'Kaplan Meier survival curves with 95% confidence intervals, early signal stratification, and read only wallet checks for Solana launchpad tokens.',
    images: [
      {
        url: '/api/og?lp=all&window=24h&preset=default',
        width: 1200,
        height: 630,
        alt: 'Half-Life — Solana Launchpad Token Survival Analytics',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/api/og?lp=all&window=24h&preset=default'],
  },
  other: {
    'site-kind': 'software',
    'page-type': 'software',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-type="software"
      data-radius="sharp"
      data-buttons="pill"
      data-motion=""
      className="h-full antialiased"
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@400..700&family=Geist+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
