import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth-helpers';
import { FocalBusinessClient } from '@/components/focal/focal-business-client';

export const dynamic = 'force-dynamic';

export default async function FocalBusinessPage({
  params,
  searchParams,
}: {
  params: Promise<{ businessId: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await requireUser(['FOCAL_PERSON', 'ADMIN']);
  const { businessId } = await params;
  const sp = await searchParams;

  const business = await prisma.businessProfile.findUnique({
    where: { id: businessId },
    include: {
      owner: { select: { name: true } },
      focalAssignment: { select: { focalPersonId: true } },
    },
  });

  if (!business) notFound();
  if (user.role === 'FOCAL_PERSON' && business.focalAssignment?.focalPersonId !== user.id) {
    notFound();
  }

  const [
    teamMembers,
    services,
    requests,
    milestones,
    tasks,
    campaigns,
    products,
    suppliers,
    orders,
    invoices,
  ] = await Promise.all([
    prisma.user.findMany({
      where: { role: 'TEAM_MEMBER', status: 'ACTIVE' },
      select: { id: true, name: true, specialty: true },
    }),
    prisma.service.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
      select: { id: true, nameEn: true },
    }),
    prisma.serviceRequest.findMany({
      where: { businessId },
      orderBy: { createdAt: 'desc' },
      include: {
        service: { select: { nameEn: true } },
        _count: { select: { quotes: true } },
      },
    }),
    prisma.roadmapMilestone.findMany({
      where: { businessId },
      orderBy: { sortOrder: 'asc' },
    }),
    prisma.task.findMany({
      where: { businessId },
      orderBy: { createdAt: 'desc' },
      include: { assignedTo: { select: { name: true } } },
    }),
    prisma.adCampaign.findMany({ where: { businessId }, orderBy: { createdAt: 'desc' } }),
    prisma.product.findMany({ where: { businessId }, orderBy: { createdAt: 'desc' } }),
    prisma.supplier.findMany({ where: { businessId }, orderBy: { updatedAt: 'desc' } }),
    prisma.orderRecord.findMany({ where: { businessId }, orderBy: { orderDate: 'desc' }, take: 50 }),
    prisma.invoice.findMany({
      where: { businessId },
      orderBy: { dueDate: 'desc' },
      include: { paymentClaims: true },
    }),
  ]);

  return (
    <FocalBusinessClient
      business={{
        id: business.id,
        businessName: business.businessName,
        city: business.city,
        category: business.category,
        ownerName: business.owner.name,
      }}
      currentUserId={user.id}
      defaultTab={sp.tab || 'requests'}
      teamMembers={teamMembers}
      services={services}
      requests={requests.map((r) => ({
        id: r.id,
        serviceName: r.service.nameEn,
        goal: r.goal,
        stage: r.stage,
        quotesCount: r._count.quotes,
      }))}
      milestones={milestones.map((m) => ({
        id: m.id,
        title: m.title,
        phase: m.phase,
        status: m.status,
        targetDate: m.targetDate ? m.targetDate.toISOString() : null,
      }))}
      tasks={tasks.map((t) => ({
        id: t.id,
        title: t.title,
        specialty: t.specialty,
        status: t.status,
        assigneeName: t.assignedTo?.name ?? null,
      }))}
      campaigns={campaigns.map((c) => ({
        id: c.id,
        name: c.name,
        status: c.status,
        budget: c.budget,
      }))}
      products={products.map((p) => ({
        id: p.id,
        name: p.name,
        price: p.price,
        cost: p.cost,
        photoStatus: p.photoStatus,
        evaluationNotes: p.evaluationNotes,
      }))}
      suppliers={suppliers.map((s) => ({
        id: s.id,
        name: s.name,
        item: s.item,
        price: s.price,
        status: s.status,
      }))}
      orders={orders.map((o) => ({
        id: o.id,
        orderRef: o.orderRef,
        customerFirstName: o.customerFirstName,
        amount: o.amount,
        status: o.status,
      }))}
      invoices={invoices.map((i) => ({
        id: i.id,
        invoiceNumber: i.invoiceNumber,
        title: i.title,
        amount: i.amount,
        status: i.status,
        claims: i.paymentClaims.map((c) => ({
          id: c.id,
          amount: c.amount,
          referenceNote: c.referenceNote,
          status: c.status,
        })),
      }))}
    />
  );
}
