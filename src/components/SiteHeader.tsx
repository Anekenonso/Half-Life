'use client';

import { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HalfLifeMark } from './HalfLifeMark';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/wallet', label: 'Wallet Check' },
  { href: '/methodology', label: 'Methodology' },
];

function NavLinksList({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-3 text-xs sm:gap-5 sm:text-sm">
      {NAV_ITEMS.map((item) => {
        const active =
          pathname !== null && (pathname === item.href || pathname.startsWith(`${item.href}/`));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`relative whitespace-nowrap py-1.5 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
              active
                ? 'font-medium text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-accent'
                : 'text-muted hover:text-foreground'
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function ActiveNavLinks() {
  const pathname = usePathname();
  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLLinkElement | HTMLStyleElement>(
      'link[rel="stylesheet"][href*="/assets/"], style[data-hl-landing-style]'
    );
    for (const node of nodes) {
      node.disabled = true;
    }
    document.documentElement.classList.remove('m-enter', 'm-enter-done', 'mo-js', 'mo-safe');
  }, [pathname]);
  return <NavLinksList pathname={pathname} />;
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-2.5 focus:z-50 focus:rounded-full focus:bg-accent focus:px-3.5 focus:py-1.5 focus:text-xs focus:font-medium focus:text-accent-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        Skip to main content
      </a>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-sm font-medium tracking-tight text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <HalfLifeMark size={20} />
          <span>Half-Life</span>
          <span className="hidden text-xs font-normal text-muted sm:inline">
            Solana Launchpad Survival
          </span>
        </Link>
        <Suspense fallback={<NavLinksList pathname={null} />}>
          <ActiveNavLinks />
        </Suspense>
      </div>
    </header>
  );
}
