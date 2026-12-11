import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export default function DashboardNotFound() {
  return (
    <Card>
      <CardContent className="space-y-3 py-8 text-center">
        <h2 className="font-serif text-lg font-semibold text-navy">Record not found</h2>
        <p className="text-sm text-muted">
          The item you requested does not exist or belongs to another workspace.
        </p>
        <Link href="/dashboard">
          <Button variant="primary">Back to Home</Button>
        </Link>
      </CardContent>
    </Card>
  );
}
