import { SiteHeader } from '@/components/SiteHeader';
import { AttributionFooter } from '@/components/AttributionFooter';
import '../globals.css';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-col bg-background text-foreground">
      <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </main>
      <AttributionFooter />
    </div>
  );
}
