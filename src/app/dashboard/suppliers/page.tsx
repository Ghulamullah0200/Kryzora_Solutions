import { prisma } from '@/lib/prisma';
import { requireOwnerWorkspace } from '@/lib/owner-context';
import { SuppliersClient } from '@/components/dashboard/suppliers-client';

export const dynamic = 'force-dynamic';

export default async function SuppliersPage() {
  const { business } = await requireOwnerWorkspace();

  const suppliers = await prisma.supplier.findMany({
    where: { businessId: business.id },
    orderBy: { updatedAt: 'desc' },
  });

  return (
    <SuppliersClient
      businessId={business.id}
      suppliers={suppliers.map((s) => ({
        id: s.id,
        name: s.name,
        item: s.item,
        price: s.price,
        unit: s.unit,
        leadTime: s.leadTime,
        reliabilityScore: s.reliabilityScore,
        status: s.status,
        notes: s.notes,
        lastUpdatedName: s.lastUpdatedName,
      }))}
    />
  );
}
