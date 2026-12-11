import { subDays } from 'date-fns';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth-helpers';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  await requireUser(['ADMIN']);

  const thirtyDaysAgo = subDays(new Date(), 30);

  const [
    businesses,
    newRegistrations,
    requestsByStage,
    invoices,
    feedbackAgg,
    deliveredRequests,
  ] = await Promise.all([
    prisma.businessProfile.findMany({ select: { stage: true, category: true } }),
    prisma.user.count({ where: { role: 'BUSINESS_OWNER', createdAt: { gte: thirtyDaysAgo } } }),
    prisma.serviceRequest.groupBy({
      by: ['stage'],
      _count: { _all: true },
    }),
    prisma.invoice.findMany({ select: { amount: true, status: true } }),
    prisma.feedback.aggregate({ _avg: { rating: true }, _count: { _all: true } }),
    prisma.serviceRequest.findMany({
      where: { stage: { in: ['DELIVERED', 'CLOSED'] } },
      select: { createdAt: true, updatedAt: true },
    }),
  ]);

  const totalInvoiced = invoices.reduce((s, i) => s + i.amount, 0);
  const totalPaid = invoices
    .filter((i) => i.status === 'PAID')
    .reduce((s, i) => s + i.amount, 0);

  const avgTurnaroundDays =
    deliveredRequests.length > 0
      ? Math.round(
          deliveredRequests.reduce(
            (s, r) => s + (r.updatedAt.getTime() - r.createdAt.getTime()) / 86400000,
            0,
          ) / deliveredRequests.length,
        )
      : 0;

  const byStage: Record<string, number> = {};
  const byCategory: Record<string, number> = {};
  for (const b of businesses) {
    byStage[b.stage] = (byStage[b.stage] ?? 0) + 1;
    byCategory[b.category] = (byCategory[b.category] ?? 0) + 1;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-navy">Admin Operations Overview</h1>
        <p className="mt-1 text-sm text-muted">
          Platform-wide registrations, active requests, billing totals, and satisfaction metrics.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">Total Businesses</p>
            <p className="mt-1 font-serif text-2xl font-semibold text-navy">{businesses.length}</p>
            <p className="mt-1 text-xs text-muted">{newRegistrations} new owners (30d)</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">Invoiced vs Paid</p>
            <p className="mt-1 font-serif text-xl font-semibold text-navy">
              PKR {totalPaid.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-muted">
              of PKR {totalInvoiced.toLocaleString()} invoiced
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">Avg Service Turnaround</p>
            <p className="mt-1 font-serif text-2xl font-semibold text-navy">
              {avgTurnaroundDays} days
            </p>
            <p className="mt-1 text-xs text-muted">
              Across {deliveredRequests.length} delivered requests
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">Owner Satisfaction</p>
            <p className="mt-1 font-serif text-2xl font-semibold text-navy">
              {feedbackAgg._avg.rating ? feedbackAgg._avg.rating.toFixed(1) : '—'} / 5
            </p>
            <p className="mt-1 text-xs text-muted">{feedbackAgg._count._all} feedback responses</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Businesses by Stage</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {Object.entries(byStage).map(([k, v]) => (
              <div key={k} className="flex justify-between">
                <span className="text-muted">{k.replace(/_/g, ' ')}</span>
                <span className="font-semibold text-navy">{v}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Businesses by Category</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {Object.entries(byCategory).map(([k, v]) => (
              <div key={k} className="flex justify-between">
                <span className="text-muted">{k}</span>
                <span className="font-semibold text-navy">{v}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Service Requests by Stage</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {requestsByStage.map((r) => (
              <div key={r.stage} className="flex justify-between">
                <span className="text-muted">{r.stage.replace(/_/g, ' ')}</span>
                <span className="font-semibold text-navy">{r._count._all}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
