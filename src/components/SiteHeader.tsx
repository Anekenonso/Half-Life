'use client';

import { Suspense } from 'react';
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
            className={`relative whitespace-nowrap py-1.5 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6b3a] focus-visible:ring-offset-2 ${
              active
                ? 'font-medium text-[#0a0a0a] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-[#1f6b3a]'
                : 'text-[#525252] hover:text-[#0a0a0a]'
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
  return <NavLinksList pathname={pathname} />;
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-black/10 bg-[#f8f8f8]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-sm font-medium tracking-tight text-[#0a0a0a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6b3a] focus-visible:ring-offset-2"
        >
          <HalfLifeMark size={20} />
          <span>Half-Life</span>
          <span className="hidden text-xs font-normal text-[#525252] sm:inline">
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
