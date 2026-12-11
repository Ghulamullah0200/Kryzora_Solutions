import { requireUser } from '@/lib/auth-helpers';
import { AppShell } from '@/components/layout/app-shell';

export const dynamic = 'force-dynamic';

export default async function TeamLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser(['TEAM_MEMBER', 'ADMIN']);

  return (
    <AppShell role={user.role} status={user.status} userName={user.name}>
      {children}
    </AppShell>
  );
}
