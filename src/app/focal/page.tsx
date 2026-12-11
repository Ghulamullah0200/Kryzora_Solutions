import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth-helpers';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function FocalPortfolioPage() {
  const user = await requireUser(['FOCAL_PERSON', 'ADMIN']);

  const assignments = await prisma.focalAssignment.findMany({
    where: user.role === 'ADMIN' ? {} : { focalPersonId: user.id },
    include: {
      business: {
        include: {
          owner: { select: { name: true, status: true } },
          tasks: { where: { status: { not: 'DONE' } } },
          serviceRequests: { where: { stage: { in: ['REQUESTED', 'IN_REVIEW'] } } },
          callbackRequests: { where: { status: 'PENDING' } },
          messageThread: {
            include: { messages: { where: { readByStaff: false }, select: { id: true } } },
          },
          deliverables: { where: { approvalStatus: 'PENDING' } },
        },
      },
    },
    orderBy: { assignedAt: 'desc' },
  });

  const now = new Date();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-navy">Assigned Portfolio</h1>
          <p className="mt-1 text-sm text-muted">
            Manage roadmaps, quotes, deliverables, suppliers, and weekly updates on behalf of each
            assigned business.
          </p>
        </div>
        <Link href="/focal/queue">
          <Button variant="primary">Open Action Queue</Button>
        </Link>
      </div>

      {assignments.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted">
            No businesses assigned yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {assignments.map(({ business }) => {
            const unreadCount = business.messageThread?.messages.length ?? 0;
            const overdueTasks = business.tasks.filter(
              (t) => t.dueDate && t.dueDate < now,
            ).length;
            const pendingCount =
              business.serviceRequests.length +
              business.callbackRequests.length +
              unreadCount +
              business.deliverables.length;

            const health =
              overdueTasks > 0
                ? 'AT_RISK'
                : pendingCount >= 3
                  ? 'NEEDS_ATTENTION'
                  : 'ON_TRACK';

            return (
              <Card key={business.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle>{business.businessName}</CardTitle>
                      <p className="mt-0.5 text-xs text-muted">
                        Owner: {business.owner.name} &middot; {business.city}
                      </p>
                    </div>
                    <StatusBadge status={health} />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-2 rounded border border-mist bg-page p-3 text-center text-xs">
                    <div>
                      <p className="text-muted">Open Tasks</p>
                      <p className="font-semibold text-navy">{business.tasks.length}</p>
                    </div>
                    <div>
                      <p className="text-muted">Unread Msgs</p>
                      <p className="font-semibold text-navy">{unreadCount}</p>
                    </div>
                    <div>
                      <p className="text-muted">Callbacks</p>
                      <p className="font-semibold text-bronze">{business.callbackRequests.length}</p>
                    </div>
                  </div>
                  <Link href={`/focal/businesses/${business.id}`} className="block">
                    <Button variant="navy" className="w-full">
                      Open Business Workspace
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
