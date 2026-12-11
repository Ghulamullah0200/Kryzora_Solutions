import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth-helpers';
import { AdminStaffClient } from '@/components/admin/admin-staff-client';

export const dynamic = 'force-dynamic';

export default async function AdminStaffPage() {
  await requireUser(['ADMIN']);

  const staff = await prisma.user.findMany({
    where: { role: { in: ['FOCAL_PERSON', 'TEAM_MEMBER', 'ADMIN'] } },
    orderBy: [{ role: 'asc' }, { name: 'asc' }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      specialty: true,
      status: true,
    },
  });

  return <AdminStaffClient staff={staff} />;
}
