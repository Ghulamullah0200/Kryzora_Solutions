import { redirect } from 'next/navigation';
import { getCurrentUser, getHomeRouteForRole } from '@/lib/auth-helpers';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function PostLoginPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  if (user.role === 'BUSINESS_OWNER') {
    const profile = await prisma.businessProfile.findUnique({
      where: { ownerId: user.id },
      select: { onboardingCompleted: true },
    });
    if (!profile || !profile.onboardingCompleted) {
      redirect('/onboarding');
    }
    redirect('/dashboard');
  }

  redirect(getHomeRouteForRole(user.role));
}
