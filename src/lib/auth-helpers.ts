import { redirect } from 'next/navigation';
import type { Role } from '@prisma/client';
import { auth } from './auth';
import type { SessionUser } from './auth.config';
import { prisma } from './prisma';
import { AuthorizationError, assertAccountActive, canAccessBusiness } from './permissions';

export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user) return null;
  const user = session.user as unknown as SessionUser;
  if (!user.id) return null;
  return user;
}

export async function requireUser(allowedRoles?: Role[]): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }
  if (user.status === 'BLOCKED') {
    redirect('/login?error=blocked');
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    redirect(getHomeRouteForRole(user.role));
  }
  return user;
}

export async function requireActionActor(allowedRoles?: Role[]): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthorizationError('Authentication required.', 401);
  }
  assertAccountActive(user, true);
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw new AuthorizationError('Insufficient permissions for this action.', 403);
  }
  return user;
}

/**
 * Verifies strict tenant isolation against the database for any business-owned read or write.
 */
export async function requireBusinessContext(
  targetBusinessId: string,
  options: { allowRestricted?: boolean; allowTeamMember?: boolean } = {},
): Promise<{ actor: SessionUser; businessId: string; isManagingOnBehalf: boolean }> {
  const actor = await requireActionActor();
  assertAccountActive(actor, options.allowRestricted ?? false);

  const business = await prisma.businessProfile.findUnique({
    where: { id: targetBusinessId },
    select: {
      id: true,
      focalAssignment: { select: { focalPersonId: true } },
    },
  });

  if (!business) {
    throw new AuthorizationError('Business not found.', 404);
  }

  let hasAssignedTask = false;
  if (actor.role === 'TEAM_MEMBER' && options.allowTeamMember) {
    const taskCount = await prisma.task.count({
      where: {
        businessId: business.id,
        OR: [{ assignedToId: actor.id }, ...(actor.specialty ? [{ specialty: actor.specialty }] : [])],
      },
    });
    hasAssignedTask = taskCount > 0;
  }

  const allowed = canAccessBusiness({
    actor,
    targetBusinessId: business.id,
    assignedFocalPersonId: business.focalAssignment?.focalPersonId ?? null,
    hasAssignedTask,
  });

  if (!allowed) {
    throw new AuthorizationError('You do not have permission to access this business.', 403);
  }

  return {
    actor,
    businessId: business.id,
    isManagingOnBehalf: actor.role !== 'BUSINESS_OWNER',
  };
}

export function getHomeRouteForRole(role: Role): string {
  switch (role) {
    case 'ADMIN':
      return '/admin';
    case 'FOCAL_PERSON':
      return '/focal';
    case 'TEAM_MEMBER':
      return '/team';
    case 'BUSINESS_OWNER':
    default:
      return '/dashboard';
  }
}
