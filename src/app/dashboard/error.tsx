'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <Card>
      <CardContent className="space-y-3 py-8 text-center">
        <h2 className="font-serif text-lg font-semibold text-navy">Unable to load section</h2>
        <p className="text-sm text-muted">{error.message || 'Please try again.'}</p>
        <Button variant="primary" onClick={reset}>
          Retry
        </Button>
      </CardContent>
    </Card>
  );
}
