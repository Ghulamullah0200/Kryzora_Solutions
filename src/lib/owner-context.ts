import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth-helpers';

export async function requireOwnerWorkspace() {
  const user = await requireUser(['BUSINESS_OWNER', 'ADMIN']);

  const business = await prisma.businessProfile.findUnique({
    where: { ownerId: user.id },
    include: {
      package: true,
      focalAssignment: {
        include: {
          focalPerson: { select: { id: true, name: true, email: true } },
        },
      },
    },
  });

  if (!business || !business.onboardingCompleted) {
    redirect('/onboarding');
  }

  return { user, business };
}
