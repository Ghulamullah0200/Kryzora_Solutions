import { format } from 'date-fns';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth-helpers';
import { resolveInboxItemAction } from '@/actions/staff-actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function AdminInboxesPage() {
  await requireUser(['ADMIN']);

  const [contacts, feedbacks] = await Promise.all([
    prisma.contactMessage.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
    prisma.feedback.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        business: { select: { businessName: true } },
        user: { select: { name: true } },
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-navy">Inboxes</h1>
        <p className="mt-1 text-sm text-muted">
          Public Contact Us submissions and business owner feedback.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Contact Messages ({contacts.length})</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-mist p-0">
          {contacts.length === 0 ? (
            <p className="p-5 text-sm text-muted">No contact inquiries yet.</p>
          ) : (
            contacts.map((c) => (
              <div
                key={c.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-navy">{c.name}</p>
                    <span className="text-xs text-muted">{c.contactInfo}</span>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="text-xs font-medium text-bronze">{c.subject}</p>
                  <p className="text-sm text-ink">{c.message}</p>
                  <p className="text-xs text-muted">{format(c.createdAt, 'MMM d, yyyy · h:mm a')}</p>
                </div>
                <form
                  action={async () => {
                    'use server';
                    await resolveInboxItemAction(
                      'contact',
                      c.id,
                      c.status === 'OPEN' ? 'RESOLVED' : 'OPEN',
                    );
                  }}
                >
                  <Button type="submit" variant="secondary" size="sm">
                    {c.status === 'OPEN' ? 'Mark Resolved' : 'Reopen'}
                  </Button>
                </form>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Owner Feedback ({feedbacks.length})</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-mist p-0">
          {feedbacks.length === 0 ? (
            <p className="p-5 text-sm text-muted">No feedback submitted yet.</p>
          ) : (
            feedbacks.map((f) => (
              <div
                key={f.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-navy">
                      {f.business.businessName} ({f.user.name})
                    </p>
                    <span className="rounded bg-bronze-soft px-2 py-0.5 text-xs font-medium text-bronze">
                      {f.rating} / 5
                    </span>
                    <StatusBadge status={f.status} />
                  </div>
                  <p className="text-xs text-muted">{f.category}</p>
                  <p className="text-sm text-ink">{f.message}</p>
                </div>
                <form
                  action={async () => {
                    'use server';
                    await resolveInboxItemAction(
                      'feedback',
                      f.id,
                      f.status === 'OPEN' ? 'RESOLVED' : 'OPEN',
                    );
                  }}
                >
                  <Button type="submit" variant="secondary" size="sm">
                    {f.status === 'OPEN' ? 'Mark Resolved' : 'Reopen'}
                  </Button>
                </form>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
