import Link from 'next/link';
import './globals.css';

export const metadata = {
  title: 'Page not found | Half-Life',
};

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-4 text-center text-foreground">
      <p className="font-mono text-xs text-accent">Half-Life</p>
      <h1 className="text-3xl font-medium leading-snug tracking-tight">
        This page didn&apos;t survive.
      </h1>
      <p className="max-w-md text-sm leading-relaxed text-muted">
        The page you&apos;re looking for isn&apos;t here. The median launchpad
        token lasts about two hours — this link lasted even less.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
        <Link
          href="/"
          className="rounded-full bg-accent px-4 py-2 font-medium text-white hover:bg-accent-hover"
        >
          Back to Half-Life
        </Link>
        <Link
          href="/dashboard"
          className="rounded-full border border-border-strong bg-background px-4 py-2 font-medium text-foreground hover:bg-surface"
        >
          Open the dashboard
        </Link>
      </div>
    </main>
  );
}
