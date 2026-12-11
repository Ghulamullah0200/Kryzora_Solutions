import { requireUser } from '@/lib/auth-helpers';
import { AppShell } from '@/components/layout/app-shell';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser(['ADMIN']);

  return (
    <AppShell role={user.role} status={user.status} userName={user.name}>
      {children}
    </AppShell>
  );
}
