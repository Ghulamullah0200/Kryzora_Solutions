import Link from 'next/link';
import { format } from 'date-fns';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth-helpers';
import { updateCallbackStatusAction } from '@/actions/staff-actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function FocalQueuePage() {
  const user = await requireUser(['FOCAL_PERSON', 'ADMIN']);

  const bizIds =
    user.role === 'ADMIN'
      ? undefined
      : (
          await prisma.focalAssignment.findMany({
            where: { focalPersonId: user.id },
            select: { businessId: true },
          })
        ).map((a) => a.businessId);

  const whereBiz = bizIds ? { businessId: { in: bizIds } } : {};

  const [callbacks, newRequests, unreadThreads, pendingApprovals] = await Promise.all([
    prisma.callbackRequest.findMany({
      where: { ...whereBiz, status: { in: ['PENDING', 'SCHEDULED'] } },
      include: { business: { select: { id: true, businessName: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.serviceRequest.findMany({
      where: { ...whereBiz, stage: 'REQUESTED' },
      include: {
        business: { select: { id: true, businessName: true } },
        service: { select: { nameEn: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.messageThread.findMany({
      where: {
        ...whereBiz,
        messages: { some: { readByStaff: false } },
      },
      include: {
        business: { select: { id: true, businessName: true } },
        messages: {
          where: { readByStaff: false },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    }),
    prisma.deliverable.findMany({
      where: { ...whereBiz, approvalStatus: 'PENDING' },
      include: { business: { select: { id: true, businessName: true } } },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-navy">Action Queue</h1>
        <p className="mt-1 text-sm text-muted">
          Callback requests appear first, followed by new service requests, unread messages, and
          owner approvals pending.
        </p>
      </div>

      {/* 1. Callback Requests (Top priority) */}
      <Card>
        <CardHeader>
          <CardTitle>Callback Requests ({callbacks.length})</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-mist p-0">
          {callbacks.length === 0 ? (
            <p className="p-5 text-sm text-muted">No pending callback requests.</p>
          ) : (
            callbacks.map((cb) => (
              <div
                key={cb.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/focal/businesses/${cb.business.id}`}
                      className="font-semibold text-navy hover:underline"
                    >
                      {cb.business.businessName}
                    </Link>
                    <StatusBadge status={cb.status} />
                  </div>
                  <p className="text-sm text-ink">
                    {cb.preferredDay} · {cb.preferredTimeSlot} — {cb.topic}
                  </p>
                </div>
                <div className="flex gap-2">
                  <form
                    action={async () => {
                      'use server';
                      await updateCallbackStatusAction(cb.businessId, cb.id, 'COMPLETED');
                    }}
                  >
                    <Button type="submit" variant="primary" size="sm">
                      Mark Called
                    </Button>
                  </form>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* 2. New Service Requests */}
      <Card>
        <CardHeader>
          <CardTitle>New Service Requests ({newRequests.length})</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-mist p-0">
          {newRequests.length === 0 ? (
            <p className="p-5 text-sm text-muted">No unquoted service requests.</p>
          ) : (
            newRequests.map((r) => (
              <div
                key={r.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-semibold text-navy">
                    {r.business.businessName} — {r.service.nameEn}
                  </p>
                  <p className="text-sm text-muted">{r.goal}</p>
                </div>
                <Link href={`/focal/businesses/${r.business.id}`}>
                  <Button variant="secondary" size="sm">
                    Send Quote
                  </Button>
                </Link>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* 3. Unread Owner Messages */}
      <Card>
        <CardHeader>
          <CardTitle>Unread Messages ({unreadThreads.length})</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-mist p-0">
          {unreadThreads.length === 0 ? (
            <p className="p-5 text-sm text-muted">All owner messages read.</p>
          ) : (
            unreadThreads.map((t) => (
              <div
                key={t.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-semibold text-navy">{t.business.businessName}</p>
                  <p className="text-sm text-muted">{t.messages[0]?.body ?? 'New message'}</p>
                </div>
                <Link href={`/focal/businesses/${t.business.id}?tab=messages`}>
                  <Button variant="secondary" size="sm">
                    Reply
                  </Button>
                </Link>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* 4. Approvals Waiting on Owner */}
      <Card>
        <CardHeader>
          <CardTitle>Approvals Waiting on Owner ({pendingApprovals.length})</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-mist p-0">
          {pendingApprovals.length === 0 ? (
            <p className="p-5 text-sm text-muted">No pending deliverables waiting on clients.</p>
          ) : (
            pendingApprovals.map((d) => (
              <div key={d.id} className="flex items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-medium text-navy">
                    {d.business.businessName}: {d.title}
                  </p>
                  <p className="text-xs text-muted">
                    Sent {format(d.createdAt, 'MMM d')} · Round {d.currentRound} of{' '}
                    {d.maxRevisionRounds}
                  </p>
                </div>
                <StatusBadge status={d.approvalStatus} />
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
