import { format } from 'date-fns';
import { prisma } from '@/lib/prisma';
import { requireOwnerWorkspace } from '@/lib/owner-context';
import { AdsClient } from '@/components/dashboard/ads-client';

export const dynamic = 'force-dynamic';

export default async function AdsPage() {
  const { business } = await requireOwnerWorkspace();

  const campaigns = await prisma.adCampaign.findMany({
    where: { businessId: business.id },
    orderBy: { startDate: 'desc' },
    include: {
      metrics: { orderBy: { entryDate: 'asc' } },
    },
  });

  return (
    <AdsClient
      campaigns={campaigns.map((c) => ({
        id: c.id,
        name: c.name,
        objective: c.objective,
        budget: c.budget,
        currency: c.currency,
        status: c.status,
        metrics: c.metrics.map((m) => ({
          id: m.id,
          dateLabel: format(m.entryDate, 'MMM d'),
          spend: m.spend,
          reach: m.reach,
          clicks: m.clicks,
          messages: m.messages,
          orders: m.orders,
        })),
      }))}
    />
  );
}
