import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth-helpers';
import { AppShell } from '@/components/layout/app-shell';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser(['BUSINESS_OWNER', 'ADMIN']);
  const unreadNotifications = await prisma.notification.count({
    where: { userId: user.id, read: false },
  });

  return (
    <AppShell
      role={user.role}
      status={user.status}
      userName={user.name}
      unreadNotifications={unreadNotifications}
    >
      {children}
    </AppShell>
  );
}
