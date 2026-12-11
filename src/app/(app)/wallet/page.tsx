import { Suspense } from 'react';
import { connection } from 'next/server';
import { WalletClient } from '@/components/WalletClient';
import { WalletProvider } from '@/components/WalletProvider';
import { getServerConfig } from '@/lib/config';

async function WalletLoader() {
  await connection();
  const cfg = getServerConfig();

  return (
    <WalletProvider>
      <WalletClient
        demoWallet={cfg.demoWallet || null}
        rpcConfigured={Boolean(cfg.solanaRpcUrl)}
      />
    </WalletProvider>
  );
}

export default function WalletPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-5" role="status" aria-busy="true">
          <div className="h-10 w-1/2 animate-pulse rounded motion-reduce:animate-none bg-surface" />
          <div className="h-28 w-full animate-pulse rounded motion-reduce:animate-none border border-border bg-card" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="h-20 animate-pulse rounded motion-reduce:animate-none border border-border bg-card" />
            <div className="h-20 animate-pulse rounded motion-reduce:animate-none border border-border bg-card" />
            <div className="h-20 animate-pulse rounded motion-reduce:animate-none border border-border bg-card" />
            <div className="h-20 animate-pulse rounded motion-reduce:animate-none border border-border bg-card" />
          </div>
        </div>
      }
    >
      <WalletLoader />
    </Suspense>
  );
}
