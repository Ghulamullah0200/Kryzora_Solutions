import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth-helpers';
import { AdminCatalogClient } from '@/components/admin/admin-catalog-client';

export const dynamic = 'force-dynamic';

export default async function AdminCatalogPage() {
  await requireUser(['ADMIN']);

  const [services, packages] = await Promise.all([
    prisma.service.findMany({ orderBy: { sortOrder: 'asc' } }),
    prisma.package.findMany({ orderBy: { sortOrder: 'asc' } }),
  ]);

  return <AdminCatalogClient services={services} packages={packages} />;
}
