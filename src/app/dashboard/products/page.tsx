import { prisma } from '@/lib/prisma';
import { requireOwnerWorkspace } from '@/lib/owner-context';
import { ProductsClient } from '@/components/dashboard/products-client';

export const dynamic = 'force-dynamic';

export default async function ProductsPage() {
  const { business } = await requireOwnerWorkspace();

  const products = await prisma.product.findMany({
    where: { businessId: business.id },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <ProductsClient
      businessId={business.id}
      products={products.map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        price: p.price,
        cost: p.cost,
        photoStatus: p.photoStatus,
        evaluationNotes: p.evaluationNotes,
      }))}
    />
  );
}
