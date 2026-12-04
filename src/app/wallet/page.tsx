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
        <div className="space-y-4">
          <div className="h-8 w-1/2 animate-pulse rounded bg-zinc-800" />
          <div className="h-32 animate-pulse rounded-xl bg-zinc-900" />
        </div>
      }
    >
      <WalletLoader />
    </Suspense>
  );
}
