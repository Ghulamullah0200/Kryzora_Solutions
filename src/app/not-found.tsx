import Link from 'next/link';
import { BrandLogo } from '@/components/ui/logo';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-page px-4 py-12">
      <div className="mb-6">
        <BrandLogo />
      </div>
      <Card className="w-full max-w-md">
        <CardContent className="space-y-4 p-6 text-center">
          <h1 className="font-serif text-2xl font-semibold text-navy">Page not found</h1>
          <p className="text-sm text-muted">
            The page you are looking for may have moved or is not available.
          </p>
          <Link href="/" className="inline-block">
            <Button variant="primary">Return Home</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
