import Link from 'next/link';
import { format } from 'date-fns';
import {
  AlertCircle,
  Briefcase,
  Compass,
  MessageSquare,
  PhoneCall,
  UserCheck,
} from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { requireOwnerWorkspace } from '@/lib/owner-context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';

export const dynamic = 'force-dynamic';

export default async function OwnerDashboardPage() {
  const { user, business } = await requireOwnerWorkspace();

  const [
    milestones,
    pendingQuotes,
    pendingDeliverables,
    unpaidInvoices,
    unreadMessages,
    activeRequests,
    latestUpdate,
  ] = await Promise.all([
    prisma.roadmapMilestone.findMany({
      where: { businessId: business.id },
      orderBy: { sortOrder: 'asc' },
    }),
    prisma.quote.findMany({
      where: { businessId: business.id, status: 'PENDING' },
      include: { serviceRequest: { include: { service: { select: { nameEn: true } } } } },
    }),
    prisma.deliverable.findMany({
      where: { businessId: business.id, approvalStatus: 'PENDING' },
    }),
    prisma.invoice.findMany({
      where: { businessId: business.id, status: { in: ['ISSUED', 'OVERDUE'] } },
    }),
    prisma.message.count({
      where: { businessId: business.id, readByOwner: false },
    }),
    prisma.serviceRequest.findMany({
      where: {
        businessId: business.id,
        stage: { notIn: ['CLOSED', 'CANCELLED'] },
      },
      include: { service: { select: { nameEn: true } } },
      orderBy: { updatedAt: 'desc' },
      take: 5,
    }),
    prisma.weeklyUpdate.findFirst({
      where: { businessId: business.id },
      orderBy: { weekOf: 'desc' },
      include: { author: { select: { name: true } } },
    }),
  ]);

  const doneCount = milestones.filter((m) => m.status === 'DONE').length;
  const totalCount = milestones.length;
  const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
  const circumference = 2 * Math.PI * 28;
  const strokeDashoffset = circumference - (progressPct / 100) * circumference;

  const nextMilestones = milestones.filter((m) => m.status !== 'DONE').slice(0, 3);

  const attentionItems: Array<{ label: string; href: string; detail: string }> = [
    ...pendingQuotes.map((q) => ({
      label: `Quote ready: ${q.serviceRequest.service.nameEn}`,
      detail: `${q.currency} ${q.priceAmount.toLocaleString()} — Accept or decline`,
      href: '/dashboard/services',
    })),
    ...pendingDeliverables.map((d) => ({
      label: `Deliverable awaiting approval: ${d.title}`,
      detail: `Round ${d.currentRound} of ${d.maxRevisionRounds}`,
      href: '/dashboard/deliverables',
    })),
    ...unpaidInvoices.map((inv) => ({
      label: `Invoice ${inv.invoiceNumber} (${inv.status})`,
      detail: `${inv.currency} ${inv.amount.toLocaleString()} due ${format(inv.dueDate, 'MMM d')}`,
      href: '/dashboard/billing',
    })),
    ...(unreadMessages > 0
      ? [
          {
            label: `${unreadMessages} unread message${unreadMessages > 1 ? 's' : ''}`,
            detail: 'From your Kryzora Focal Person',
            href: '/dashboard/messages',
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      {/* Top Business & Progress Row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-bronze">
                Business Workspace
              </p>
              <h1 className="mt-1 font-serif text-2xl font-semibold text-navy">
                {business.businessName}
              </h1>
              <p className="mt-1 text-sm text-muted">
                {business.city} &middot; {business.category.toLowerCase()} &middot; Owner:{' '}
                {user.name}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink">
                <span className="inline-flex items-center gap-1.5 rounded border border-mist bg-page px-2.5 py-1">
                  <UserCheck className="h-3.5 w-3.5 text-bronze" strokeWidth={1.5} />
                  <span>
                    Focal Person:{' '}
                    <strong>{business.focalAssignment?.focalPerson.name ?? 'Assigning soon'}</strong>
                  </span>
                </span>
                {business.package ? (
                  <span className="rounded border border-mist bg-page px-2.5 py-1">
                    Package: <strong>{business.package.nameEn}</strong>
                  </span>
                ) : null}
              </div>
            </div>

            {/* Roadmap Progress Ring */}
            <Link
              href="/dashboard/roadmap"
              className="flex shrink-0 items-center gap-3 rounded border border-mist bg-page p-3 hover:border-bronze"
            >
              <svg width="68" height="68" viewBox="0 0 68 68" aria-hidden="true">
                <circle
                  cx="34"
                  cy="34"
                  r="28"
                  fill="none"
                  stroke="#E1E8F0"
                  strokeWidth="6"
                />
                <circle
                  cx="34"
                  cy="34"
                  r="28"
                  fill="none"
                  stroke="#96691D"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  transform="rotate(-90 34 34)"
                />
                <text
                  x="34"
                  y="38"
                  textAnchor="middle"
                  className="fill-navy text-xs font-semibold"
                >
                  {progressPct}%
                </text>
              </svg>
              <div>
                <p className="text-xs font-semibold text-navy">Roadmap</p>
                <p className="text-xs text-muted">
                  {doneCount} of {totalCount} done
                </p>
              </div>
            </Link>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 p-4">
            <Link href="/dashboard/services" className="block">
              <Button variant="primary" className="w-full justify-start">
                <Briefcase className="h-4 w-4" strokeWidth={1.5} />
                <span>Request a service</span>
              </Button>
            </Link>
            <Link href="/dashboard/messages" className="block">
              <Button variant="secondary" className="w-full justify-start">
                <MessageSquare className="h-4 w-4" strokeWidth={1.5} />
                <span>Message my focal person</span>
              </Button>
            </Link>
            <Link href="/dashboard/messages?callback=1" className="block">
              <Button variant="secondary" className="w-full justify-start">
                <PhoneCall className="h-4 w-4" strokeWidth={1.5} />
                <span>Request a callback</span>
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Needs Your Attention */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-bronze" strokeWidth={1.5} />
            <CardTitle>Needs your attention</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          {attentionItems.length === 0 ? (
            <p className="text-sm text-muted">
              You are all caught up. No pending quotes, approvals, or unpaid invoices right now.
            </p>
          ) : (
            <div className="divide-y divide-mist">
              {attentionItems.map((item, i) => (
                <Link
                  key={`${item.href}-${i}`}
                  href={item.href}
                  className="flex min-h-[48px] flex-col justify-between gap-1 py-3 hover:bg-page sm:flex-row sm:items-center sm:px-2"
                >
                  <div>
                    <p className="text-sm font-medium text-navy">{item.label}</p>
                    <p className="text-xs text-muted">{item.detail}</p>
                  </div>
                  <span className="text-xs font-medium text-bronze">Open &rarr;</span>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Active Services + Next 3 Milestones */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Active Services</CardTitle>
            <Link href="/dashboard/services" className="text-xs font-medium text-bronze hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {activeRequests.length === 0 ? (
              <p className="text-sm text-muted">
                No active service requests yet.{' '}
                <Link href="/dashboard/services" className="font-medium text-bronze hover:underline">
                  Request your first service
                </Link>
                .
              </p>
            ) : (
              <div className="divide-y divide-mist">
                {activeRequests.map((req) => (
                  <div key={req.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-navy">{req.service.nameEn}</p>
                      <p className="truncate text-xs text-muted">{req.goal}</p>
                    </div>
                    <StatusBadge status={req.stage} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-bronze" strokeWidth={1.5} />
              <CardTitle>Next 3 Milestones</CardTitle>
            </div>
            <Link href="/dashboard/roadmap" className="text-xs font-medium text-bronze hover:underline">
              Full roadmap
            </Link>
          </CardHeader>
          <CardContent>
            {nextMilestones.length === 0 ? (
              <p className="text-sm text-muted">All current milestones are complete.</p>
            ) : (
              <div className="divide-y divide-mist">
                {nextMilestones.map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-navy">{m.title}</p>
                      <p className="text-xs text-muted">
                        Phase: {m.phase.toLowerCase()}
                        {m.targetDate ? ` · Target ${format(m.targetDate, 'MMM d')}` : ''}
                      </p>
                    </div>
                    <StatusBadge status={m.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Latest Weekly Update */}
      {latestUpdate ? (
        <Card>
          <CardHeader>
            <CardTitle>
              Weekly Summary ({format(latestUpdate.weekOf, 'MMM d, yyyy')})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-ink">{latestUpdate.summary}</p>
            {latestUpdate.highlights.length > 0 ? (
              <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
                {latestUpdate.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            ) : null}
            <p className="text-xs text-muted">Posted by {latestUpdate.author.name}</p>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
