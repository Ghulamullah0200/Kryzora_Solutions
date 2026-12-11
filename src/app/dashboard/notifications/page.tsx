import Link from 'next/link';
import { format } from 'date-fns';
import { Bell } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { requireOwnerWorkspace } from '@/lib/owner-context';
import { markNotificationReadAction } from '@/actions/dashboard-actions';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function NotificationsPage() {
  const { user } = await requireOwnerWorkspace();

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    take: 40,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-navy">Notifications</h1>
        <p className="mt-1 text-sm text-muted">Updates on quotes, deliverables, messages, and invoices.</p>
      </div>

      {notifications.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-10 text-center">
            <Bell className="mb-2 h-6 w-6 text-muted" strokeWidth={1.5} />
            <p className="text-sm text-muted">No notifications yet.</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="divide-y divide-mist p-0">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:px-6 ${
                  n.read ? 'bg-surface' : 'bg-bronze-soft/40'
                }`}
              >
                <div>
                  <p className="text-sm font-semibold text-navy">{n.title}</p>
                  <p className="mt-0.5 text-sm text-muted">{n.body}</p>
                  <p className="mt-1 text-xs text-muted">
                    {format(n.createdAt, 'MMM d, yyyy · h:mm a')}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {n.link ? (
                    <Link href={n.link}>
                      <Button variant="secondary" size="sm">
                        Open
                      </Button>
                    </Link>
                  ) : null}
                  {!n.read ? (
                    <form
                      action={async () => {
                        'use server';
                        await markNotificationReadAction(n.id);
                      }}
                    >
                      <Button type="submit" variant="ghost" size="sm">
                        Mark read
                      </Button>
                    </form>
                  ) : null}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
