import type { AccountStatus, Role, ServiceRequestStage } from '@prisma/client';

export interface AuthActor {
  id: string;
  role: Role;
  status: AccountStatus;
  businessId?: string | null;
}

export class AuthorizationError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 403) {
    super(message);
    this.name = 'AuthorizationError';
    this.statusCode = statusCode;
  }
}

export function assertAccountActive(actor: Pick<AuthActor, 'status'>, allowRestricted = false): void {
  if (actor.status === 'BLOCKED') {
    throw new AuthorizationError('Your account has been blocked. Contact support.', 403);
  }
  if (actor.status === 'RESTRICTED' && !allowRestricted) {
    throw new AuthorizationError(
      'Your account is currently restricted from creating or modifying requests.',
      403,
    );
  }
}

/**
 * Enforces strict tenant isolation:
 * - BUSINESS_OWNER can only access their own businessId
 * - FOCAL_PERSON can only access businesses assigned to them (caller passes assignedBusinessIds or verifies assignment)
 * - TEAM_MEMBER can access businesses they have tasks on (or read-only task context)
 * - ADMIN can access any business
 */
export function canAccessBusiness(params: {
  actor: AuthActor;
  targetBusinessId: string;
  assignedFocalPersonId?: string | null;
  hasAssignedTask?: boolean;
}): boolean {
  const { actor, targetBusinessId, assignedFocalPersonId, hasAssignedTask } = params;
  if (actor.status === 'BLOCKED') return false;
  if (!targetBusinessId) return false;

  switch (actor.role) {
    case 'ADMIN':
      return true;
    case 'BUSINESS_OWNER':
      return Boolean(actor.businessId && actor.businessId === targetBusinessId);
    case 'FOCAL_PERSON':
      return Boolean(assignedFocalPersonId && assignedFocalPersonId === actor.id);
    case 'TEAM_MEMBER':
      return Boolean(hasAssignedTask);
    default:
      return false;
  }
}

export function assertBusinessOwnerAccess(actor: AuthActor, targetBusinessId: string): void {
  assertAccountActive(actor, true);
  if (actor.role === 'ADMIN') return;
  if (actor.role === 'BUSINESS_OWNER' && actor.businessId === targetBusinessId) {
    return;
  }
  throw new AuthorizationError('You do not have access to this business.', 403);
}

const VALID_STAGE_TRANSITIONS: Record<ServiceRequestStage, ServiceRequestStage[]> = {
  REQUESTED: ['QUOTED', 'CANCELLED'],
  QUOTED: ['APPROVED', 'REQUESTED', 'CANCELLED'],
  APPROVED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['IN_REVIEW', 'CANCELLED'],
  IN_REVIEW: ['IN_PROGRESS', 'DELIVERED', 'CANCELLED'],
  DELIVERED: ['CLOSED', 'IN_REVIEW'],
  CLOSED: [],
  CANCELLED: [],
};

export function canTransitionServiceRequestStage(
  from: ServiceRequestStage,
  to: ServiceRequestStage,
): boolean {
  if (from === to) return true;
  return VALID_STAGE_TRANSITIONS[from]?.includes(to) ?? false;
}
