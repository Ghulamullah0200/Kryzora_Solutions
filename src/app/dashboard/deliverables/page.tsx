import { prisma } from '@/lib/prisma';
import { requireOwnerWorkspace } from '@/lib/owner-context';
import { DeliverablesClient } from '@/components/dashboard/deliverables-client';

export const dynamic = 'force-dynamic';

export default async function DeliverablesPage() {
  const { business } = await requireOwnerWorkspace();

  const deliverables = await prisma.deliverable.findMany({
    where: { businessId: business.id },
    orderBy: { createdAt: 'desc' },
    include: {
      approvalRounds: { orderBy: { createdAt: 'desc' } },
    },
  });

  return (
    <DeliverablesClient
      businessId={business.id}
      deliverables={deliverables.map((d) => ({
        id: d.id,
        title: d.title,
        description: d.description,
        type: d.type,
        url: d.url,
        fileName: d.fileName,
        maxRevisionRounds: d.maxRevisionRounds,
        currentRound: d.currentRound,
        approvalStatus: d.approvalStatus,
        createdAt: d.createdAt.toISOString(),
        rounds: d.approvalRounds.map((r) => ({
          id: r.id,
          roundNumber: r.roundNumber,
          decision: r.decision,
          comment: r.comment,
          createdAt: r.createdAt.toISOString(),
        })),
      }))}
    />
  );
}
