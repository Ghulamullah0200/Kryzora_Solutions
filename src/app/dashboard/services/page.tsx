import { prisma } from '@/lib/prisma';
import { requireOwnerWorkspace } from '@/lib/owner-context';
import { ServicesClient } from '@/components/dashboard/services-client';

export const dynamic = 'force-dynamic';

export default async function OwnerServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ request?: string }>;
}) {
  const { business } = await requireOwnerWorkspace();
  const sp = await searchParams;

  const [services, requests] = await Promise.all([
    prisma.service.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
    }),
    prisma.serviceRequest.findMany({
      where: { businessId: business.id },
      orderBy: { createdAt: 'desc' },
      include: {
        service: { select: { nameEn: true } },
        quotes: { orderBy: { createdAt: 'desc' } },
      },
    }),
  ]);

  return (
    <ServicesClient
      businessId={business.id}
      initialServiceId={sp.request}
      services={services.map((s) => ({
        id: s.id,
        slug: s.slug,
        nameEn: s.nameEn,
        descriptionEn: s.descriptionEn,
        inclusionsEn: s.inclusionsEn,
        typicalTimeline: s.typicalTimeline,
        defaultPriceNote: s.defaultPriceNote,
      }))}
      requests={requests.map((r) => ({
        id: r.id,
        serviceId: r.serviceId,
        serviceName: r.service.nameEn,
        goal: r.goal,
        notes: r.notes,
        stage: r.stage,
        createdAt: r.createdAt.toISOString(),
        quotes: r.quotes.map((q) => ({
          id: q.id,
          scope: q.scope,
          priceAmount: q.priceAmount,
          currency: q.currency,
          timeline: q.timeline,
          status: q.status,
          ownerComment: q.ownerComment,
        })),
      }))}
    />
  );
}
