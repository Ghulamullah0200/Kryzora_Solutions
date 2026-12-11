import { describe, expect, it } from 'vitest';
import {
  AuthorizationError,
  assertAccountActive,
  assertBusinessOwnerAccess,
  canAccessBusiness,
  canTransitionServiceRequestStage,
} from '@/lib/permissions';

describe('tenant isolation and permissions', () => {
  const ownerA = {
    id: 'user-a',
    role: 'BUSINESS_OWNER' as const,
    status: 'ACTIVE' as const,
    businessId: 'biz-a',
  };

  it('prevents Owner A from reading or modifying Owner B business data', () => {
    expect(
      canAccessBusiness({
        actor: ownerA,
        targetBusinessId: 'biz-a',
      }),
    ).toBe(true);

    expect(
      canAccessBusiness({
        actor: ownerA,
        targetBusinessId: 'biz-b',
      }),
    ).toBe(false);

    expect(() => assertBusinessOwnerAccess(ownerA, 'biz-b')).toThrow(AuthorizationError);
  });

  it('allows Focal Person only on assigned businesses and Admin on all', () => {
    const focal = {
      id: 'focal-1',
      role: 'FOCAL_PERSON' as const,
      status: 'ACTIVE' as const,
    };
    const admin = {
      id: 'admin-1',
      role: 'ADMIN' as const,
      status: 'ACTIVE' as const,
    };

    expect(
      canAccessBusiness({
        actor: focal,
        targetBusinessId: 'biz-a',
        assignedFocalPersonId: 'focal-1',
      }),
    ).toBe(true);

    expect(
      canAccessBusiness({
        actor: focal,
        targetBusinessId: 'biz-b',
        assignedFocalPersonId: 'focal-2',
      }),
    ).toBe(false);

    expect(
      canAccessBusiness({
        actor: admin,
        targetBusinessId: 'biz-b',
      }),
    ).toBe(true);
  });

  it('enforces RESTRICTED and BLOCKED account statuses', () => {
    expect(() =>
      assertAccountActive({ status: 'BLOCKED' }, true),
    ).toThrow(AuthorizationError);

    expect(() =>
      assertAccountActive({ status: 'RESTRICTED' }, false),
    ).toThrow(AuthorizationError);

    expect(() =>
      assertAccountActive({ status: 'RESTRICTED' }, true),
    ).not.toThrow();
  });
});

describe('service request stage transitions', () => {
  it('validates allowed stage progressions and rejects invalid jumps', () => {
    expect(canTransitionServiceRequestStage('REQUESTED', 'QUOTED')).toBe(true);
    expect(canTransitionServiceRequestStage('QUOTED', 'APPROVED')).toBe(true);
    expect(canTransitionServiceRequestStage('IN_PROGRESS', 'IN_REVIEW')).toBe(true);
    expect(canTransitionServiceRequestStage('IN_REVIEW', 'DELIVERED')).toBe(true);
    expect(canTransitionServiceRequestStage('CLOSED', 'IN_PROGRESS')).toBe(false);
    expect(canTransitionServiceRequestStage('REQUESTED', 'DELIVERED')).toBe(false);
  });
});
