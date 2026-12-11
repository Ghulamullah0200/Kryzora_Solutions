import Link from 'next/link';
import { format } from 'date-fns';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth-helpers';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireUser(['ADMIN']);
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const pageSize = 25;

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.auditLog.count(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-navy">Audit Log</h1>
        <p className="mt-1 text-sm text-muted">
          Chronological record of admin actions and staff &ldquo;manage on behalf&rdquo; edits.
        </p>
      </div>

      <Card>
        <CardContent className="divide-y divide-mist p-0">
          {logs.length === 0 ? (
            <p className="p-5 text-sm text-muted">No audit events recorded yet.</p>
          ) : (
            logs.map((l) => (
              <div
                key={l.id}
                className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-sm font-semibold text-navy">
                    {l.action}{' '}
                    <span className="font-normal text-muted">
                      ({l.entityType}
                      {l.entityId ? ` #${l.entityId.slice(-6)}` : ''})
                    </span>
                  </p>
                  <p className="text-xs text-muted">
                    By {l.actorName} ({l.actorRole})
                    {l.businessId ? ` · Business #${l.businessId.slice(-6)}` : ''}
                  </p>
                </div>
                <p className="text-xs text-muted">{format(l.createdAt, 'MMM d, yyyy · h:mm a')}</p>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between text-sm">
        <span className="text-muted">
          Page {page} of {totalPages} ({total} events)
        </span>
        <div className="flex gap-2">
          {page > 1 ? (
            <Link href={`/admin/audit?page=${page - 1}`}>
              <Button variant="secondary" size="sm">
                Previous
              </Button>
            </Link>
          ) : null}
          {page < totalPages ? (
            <Link href={`/admin/audit?page=${page + 1}`}>
              <Button variant="secondary" size="sm">
                Next
              </Button>
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
