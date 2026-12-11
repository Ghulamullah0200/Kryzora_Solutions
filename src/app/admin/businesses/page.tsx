import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth-helpers';
import { AdminBusinessesClient } from '@/components/admin/admin-businesses-client';

export const dynamic = 'force-dynamic';

export default async function AdminBusinessesPage() {
  await requireUser(['ADMIN']);

  const [businesses, focalPersons] = await Promise.all([
    prisma.businessProfile.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        owner: { select: { id: true, name: true, email: true, status: true, statusReason: true } },
        focalAssignment: { include: { focalPerson: { select: { id: true, name: true } } } },
      },
    }),
    prisma.user.findMany({
      where: { role: 'FOCAL_PERSON', status: 'ACTIVE' },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return (
    <AdminBusinessesClient
      focalPersons={focalPersons}
      businesses={businesses.map((b) => ({
        id: b.id,
        businessName: b.businessName,
        city: b.city,
        category: b.category,
        stage: b.stage,
        ownerId: b.owner.id,
        ownerName: b.owner.name,
        ownerEmail: b.owner.email,
        ownerStatus: b.owner.status,
        ownerStatusReason: b.owner.statusReason,
        focalPersonId: b.focalAssignment?.focalPersonId ?? null,
        focalPersonName: b.focalAssignment?.focalPerson.name ?? null,
      }))}
    />
  );
}
