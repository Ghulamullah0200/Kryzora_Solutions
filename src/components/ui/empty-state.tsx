import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { Card, CardContent } from './card';
import { Button } from './button';

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center py-10 text-center">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded border border-mist bg-page text-navy">
          <Icon className="h-5 w-5" strokeWidth={1.5} />
        </div>
        <h3 className="font-serif text-base font-semibold text-navy">{title}</h3>
        <p className="mt-1 max-w-md text-sm text-muted">{description}</p>
        {actionLabel && actionHref ? (
          <Link href={actionHref} className="mt-4">
            <Button variant="primary" size="md">
              {actionLabel}
            </Button>
          </Link>
        ) : null}
      </CardContent>
    </Card>
  );
}
