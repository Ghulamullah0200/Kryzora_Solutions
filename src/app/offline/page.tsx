import Link from 'next/link';
import { WifiOff } from 'lucide-react';
import { BrandLogo } from '@/components/ui/logo';
import { Button } from '@/components/ui/button';

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-page px-4 py-12 text-center">
      <div className="mb-6">
        <BrandLogo />
      </div>
      <div className="w-full max-w-md rounded border border-mist bg-surface p-6 shadow-card">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded border border-mist bg-page text-navy">
          <WifiOff className="h-5 w-5" strokeWidth={1.5} />
        </div>
        <h1 className="font-serif text-xl font-semibold text-navy">You are currently offline</h1>
        <p className="mt-2 text-sm text-muted">
          Check your mobile data or Wi-Fi connection and reload to view your latest roadmap, messages,
          and orders.
        </p>
        <div className="mt-5">
          <Link href="/dashboard">
            <Button variant="primary">Retry Connection</Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
