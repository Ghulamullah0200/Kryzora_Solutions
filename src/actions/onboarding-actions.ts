'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireActionActor } from '@/lib/auth-helpers';
import { generateGrowthRoadmap } from '@/lib/roadmap';
import { createNotification } from '@/lib/notifications';
import {
  onboardingStep1Schema,
  onboardingStep2Schema,
  onboardingStep3Schema,
  onboardingStep4Schema,
  onboardingStep5Schema,
  onboardingStep6Schema,
} from '@/lib/validation';

export async function saveOnboardingStepAction(
  step: number,
  rawData: Record<string, unknown>,
): Promise<{ ok: boolean; error?: string; completed?: boolean }> {
  const actor = await requireActionActor(['BUSINESS_OWNER', 'ADMIN']);

  let existing = await prisma.businessProfile.findUnique({
    where: { ownerId: actor.id },
  });

  if (step === 1) {
    const parsed = onboardingStep1Schema.safeParse(rawData);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid business details' };
    }

    if (!existing) {
      existing = await prisma.businessProfile.create({
        data: {
          ownerId: actor.id,
          businessName: parsed.data.businessName,
          category: parsed.data.category,
          city: parsed.data.city,
          stage: parsed.data.stage,
          onboardingStep: 2,
        },
      });
    } else {
      await prisma.businessProfile.update({
        where: { id: existing.id },
        data: {
          businessName: parsed.data.businessName,
          category: parsed.data.category,
          city: parsed.data.city,
          stage: parsed.data.stage,
          onboardingStep: Math.max(existing.onboardingStep, 2),
        },
      });
    }
    return { ok: true };
  }

  if (!existing) {
    return { ok: false, error: 'Please complete Step 1 first.' };
  }

  if (step === 2) {
    const parsed = onboardingStep2Schema.safeParse(rawData);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid channel details' };
    }
    await prisma.businessProfile.update({
      where: { id: existing.id },
      data: {
        salesChannels: parsed.data.salesChannels,
        instagramHandle: parsed.data.instagramHandle || null,
        whatsappInfo: parsed.data.whatsappInfo || null,
        facebookHandle: parsed.data.facebookHandle || null,
        websiteUrl: parsed.data.websiteUrl || null,
        onboardingStep: Math.max(existing.onboardingStep, 3),
      },
    });
    return { ok: true };
  }

  if (step === 3) {
    const parsed = onboardingStep3Schema.safeParse(rawData);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid numbers' };
    }
    await prisma.businessProfile.update({
      where: { id: existing.id },
      data: {
        productsCount: parsed.data.productsCount ?? null,
        monthlyOrders: parsed.data.monthlyOrders ?? null,
        adBudgetRange: parsed.data.adBudgetRange || null,
        onboardingStep: Math.max(existing.onboardingStep, 4),
      },
    });
    return { ok: true };
  }

  if (step === 4) {
    const parsed = onboardingStep4Schema.safeParse(rawData);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? 'Select your challenges' };
    }
    await prisma.businessProfile.update({
      where: { id: existing.id },
      data: {
        challenges: parsed.data.challenges,
        onboardingStep: Math.max(existing.onboardingStep, 5),
      },
    });
    return { ok: true };
  }

  if (step === 5) {
    const parsed = onboardingStep5Schema.safeParse(rawData);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? 'Select your goals' };
    }
    await prisma.businessProfile.update({
      where: { id: existing.id },
      data: {
        goals: parsed.data.goals,
        interestedServices: parsed.data.interestedServices,
        onboardingStep: Math.max(existing.onboardingStep, 6),
      },
    });
    return { ok: true };
  }

  if (step === 6) {
    const parsed = onboardingStep6Schema.safeParse(rawData);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid preferences' };
    }

    const updatedBiz = await prisma.businessProfile.update({
      where: { id: existing.id },
      data: {
        preferredContactTime: parsed.data.preferredContactTime,
        ownerGender: parsed.data.ownerGender || null,
        onboardingStep: 6,
        onboardingCompleted: true,
      },
    });

    await prisma.user.update({
      where: { id: actor.id },
      data: { language: parsed.data.language },
    });

    // Assign least-loaded active Focal Person if not yet assigned
    let assignedFocalId: string | null = null;
    const existingAssignment = await prisma.focalAssignment.findUnique({
      where: { businessId: updatedBiz.id },
    });

    if (!existingAssignment) {
      const focalPersons = await prisma.user.findMany({
        where: { role: 'FOCAL_PERSON', status: 'ACTIVE' },
        include: {
          _count: { select: { focalAssignments: true } },
        },
        orderBy: { createdAt: 'asc' },
      });

      if (focalPersons.length > 0) {
        focalPersons.sort(
          (a, b) => a._count.focalAssignments - b._count.focalAssignments,
        );
        const chosen = focalPersons[0]!;
        assignedFocalId = chosen.id;
        await prisma.focalAssignment.create({
          data: {
            businessId: updatedBiz.id,
            focalPersonId: chosen.id,
          },
        });
      }
    } else {
      assignedFocalId = existingAssignment.focalPersonId;
    }

    // Ensure message thread exists
    await prisma.messageThread.upsert({
      where: { businessId: updatedBiz.id },
      update: {},
      create: { businessId: updatedBiz.id },
    });

    // Generate Growth Roadmap if none exist yet
    const existingMilestones = await prisma.roadmapMilestone.count({
      where: { businessId: updatedBiz.id },
    });

    if (existingMilestones === 0) {
      const generated = generateGrowthRoadmap({
        stage: updatedBiz.stage,
        salesChannels: updatedBiz.salesChannels,
        websiteUrl: updatedBiz.websiteUrl,
        adBudgetRange: updatedBiz.adBudgetRange,
        challenges: updatedBiz.challenges,
        goals: updatedBiz.goals,
        interestedServices: updatedBiz.interestedServices,
      });

      const services = await prisma.service.findMany({
        select: { id: true, slug: true },
      });
      const slugToId = new Map(services.map((s) => [s.slug, s.id]));

      await prisma.roadmapMilestone.createMany({
        data: generated.map((m) => ({
          businessId: updatedBiz.id,
          title: m.title,
          description: m.description,
          phase: m.phase,
          targetDate: m.targetDate,
          status: m.status,
          sortOrder: m.sortOrder,
          recommendedServiceSlug: m.recommendedServiceSlug,
          serviceId: m.recommendedServiceSlug
            ? slugToId.get(m.recommendedServiceSlug) ?? null
            : null,
        })),
      });
    }

    if (assignedFocalId) {
      await createNotification({
        userId: assignedFocalId,
        businessId: updatedBiz.id,
        title: `New business assigned: ${updatedBiz.businessName}`,
        body: `${updatedBiz.businessName} (${updatedBiz.city}) completed onboarding and is ready for review.`,
        link: `/focal/businesses/${updatedBiz.id}`,
      });
    }

    await createNotification({
      userId: actor.id,
      businessId: updatedBiz.id,
      title: 'Your Growth Roadmap is ready',
      body: 'Explore your personalized milestones and request your first service.',
      link: '/dashboard/roadmap',
    });

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/roadmap');
    return { ok: true, completed: true };
  }

  return { ok: false, error: 'Unknown step' };
}
