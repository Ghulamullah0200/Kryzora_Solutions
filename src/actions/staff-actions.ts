'use server';

import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import type {
  MilestoneStatus,
  RoadmapPhase,
  Role,
  ServiceRequestStage,
  TaskStatus,
  TeamSpecialty,
} from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireActionActor, requireBusinessContext } from '@/lib/auth-helpers';
import { canTransitionServiceRequestStage } from '@/lib/permissions';
import { createNotification } from '@/lib/notifications';
import { recordAuditLog } from '@/lib/audit';
import {
  adCampaignSchema,
  adMetricSchema,
  contentPostSchema,
  deliverableCreateSchema,
  invoiceCreateSchema,
  quoteCreateSchema,
} from '@/lib/validation';

// ==================== FOCAL PERSON ACTIONS ====================

export async function createQuoteAction(
  businessId: string,
  raw: Record<string, unknown>,
): Promise<{ ok: boolean; error?: string }> {
  const { actor } = await requireBusinessContext(businessId);
  if (actor.role !== 'FOCAL_PERSON' && actor.role !== 'ADMIN') {
    return { ok: false, error: 'Only Focal Persons or Admins can issue quotes.' };
  }

  const parsed = quoteCreateSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid quote' };
  }

  const req = await prisma.serviceRequest.findFirst({
    where: { id: parsed.data.serviceRequestId, businessId },
    include: {
      business: { select: { ownerId: true, businessName: true } },
      service: { select: { nameEn: true } },
    },
  });
  if (!req) return { ok: false, error: 'Service request not found.' };

  await prisma.$transaction(async (tx) => {
    await tx.quote.create({
      data: {
        businessId,
        serviceRequestId: req.id,
        createdById: actor.id,
        scope: parsed.data.scope,
        priceAmount: parsed.data.priceAmount,
        timeline: parsed.data.timeline,
        status: 'PENDING',
      },
    });

    await tx.serviceRequest.update({
      where: { id: req.id },
      data: { stage: 'QUOTED' },
    });

    await tx.requestStageHistory.create({
      data: {
        businessId,
        serviceRequestId: req.id,
        fromStage: req.stage,
        toStage: 'QUOTED',
        changedById: actor.id,
        note: `Quote issued: PKR ${parsed.data.priceAmount.toLocaleString()}`,
      },
    });
  });

  await createNotification({
    userId: req.business.ownerId,
    businessId,
    title: `Quote ready: ${req.service.nameEn}`,
    body: `${actor.name} prepared a quote of PKR ${parsed.data.priceAmount.toLocaleString()} (${parsed.data.timeline}).`,
    link: '/dashboard/services',
    sendEmail: true,
  });

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    businessId,
    action: 'ISSUED_QUOTE',
    entityType: 'Quote',
    entityId: req.id,
    metadata: { priceAmount: parsed.data.priceAmount },
  });

  revalidatePath(`/focal/businesses/${businessId}`);
  revalidatePath('/dashboard/services');
  return { ok: true };
}

export async function updateRequestStageAction(
  businessId: string,
  serviceRequestId: string,
  nextStage: ServiceRequestStage,
): Promise<{ ok: boolean; error?: string }> {
  const { actor } = await requireBusinessContext(businessId);
  if (actor.role !== 'FOCAL_PERSON' && actor.role !== 'ADMIN') {
    return { ok: false, error: 'Only Focal Persons or Admins can change request stage.' };
  }

  const req = await prisma.serviceRequest.findFirst({
    where: { id: serviceRequestId, businessId },
  });
  if (!req) return { ok: false, error: 'Service request not found.' };
  if (!canTransitionServiceRequestStage(req.stage, nextStage)) {
    return { ok: false, error: `Cannot move from ${req.stage} to ${nextStage}.` };
  }

  await prisma.$transaction([
    prisma.serviceRequest.update({
      where: { id: req.id },
      data: { stage: nextStage },
    }),
    prisma.requestStageHistory.create({
      data: {
        businessId,
        serviceRequestId: req.id,
        fromStage: req.stage,
        toStage: nextStage,
        changedById: actor.id,
      },
    }),
  ]);

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    businessId,
    action: 'UPDATED_REQUEST_STAGE',
    entityType: 'ServiceRequest',
    entityId: req.id,
    metadata: { from: req.stage, to: nextStage },
  });

  revalidatePath(`/focal/businesses/${businessId}`);
  revalidatePath('/dashboard/services');
  return { ok: true };
}

export async function addRoadmapMilestoneAction(
  businessId: string,
  data: {
    title: string;
    description: string;
    phase: RoadmapPhase;
    targetDate?: string;
    serviceId?: string;
  },
): Promise<{ ok: boolean; error?: string }> {
  const { actor } = await requireBusinessContext(businessId);
  if (actor.role !== 'FOCAL_PERSON' && actor.role !== 'ADMIN') {
    return { ok: false, error: 'Only staff can edit roadmaps.' };
  }

  const count = await prisma.roadmapMilestone.count({ where: { businessId } });
  const created = await prisma.roadmapMilestone.create({
    data: {
      businessId,
      title: data.title.trim(),
      description: data.description.trim() || null,
      phase: data.phase,
      targetDate: data.targetDate ? new Date(data.targetDate) : null,
      serviceId: data.serviceId || null,
      sortOrder: count + 1,
    },
  });

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    businessId,
    action: 'ADDED_ROADMAP_MILESTONE',
    entityType: 'RoadmapMilestone',
    entityId: created.id,
  });

  revalidatePath(`/focal/businesses/${businessId}`);
  revalidatePath('/dashboard/roadmap');
  return { ok: true };
}

export async function updateMilestoneStatusAction(
  businessId: string,
  milestoneId: string,
  status: MilestoneStatus,
): Promise<{ ok: boolean; error?: string }> {
  const { actor } = await requireBusinessContext(businessId);
  if (actor.role !== 'FOCAL_PERSON' && actor.role !== 'ADMIN') {
    return { ok: false, error: 'Only staff can update milestone status.' };
  }

  await prisma.roadmapMilestone.updateMany({
    where: { id: milestoneId, businessId },
    data: { status },
  });

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    businessId,
    action: 'UPDATED_MILESTONE_STATUS',
    entityType: 'RoadmapMilestone',
    entityId: milestoneId,
    metadata: { status },
  });

  revalidatePath(`/focal/businesses/${businessId}`);
  revalidatePath('/dashboard/roadmap');
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function deleteMilestoneAction(
  businessId: string,
  milestoneId: string,
): Promise<{ ok: boolean; error?: string }> {
  const { actor } = await requireBusinessContext(businessId);
  if (actor.role !== 'FOCAL_PERSON' && actor.role !== 'ADMIN') {
    return { ok: false, error: 'Only staff can remove milestones.' };
  }
  await prisma.roadmapMilestone.deleteMany({ where: { id: milestoneId, businessId } });
  revalidatePath(`/focal/businesses/${businessId}`);
  revalidatePath('/dashboard/roadmap');
  return { ok: true };
}

export async function createTaskAction(
  businessId: string,
  data: {
    title: string;
    description?: string;
    specialty: TeamSpecialty;
    assignedToId?: string;
    serviceRequestId?: string;
    dueDate?: string;
  },
): Promise<{ ok: boolean; error?: string }> {
  const { actor } = await requireBusinessContext(businessId);
  if (actor.role !== 'FOCAL_PERSON' && actor.role !== 'ADMIN') {
    return { ok: false, error: 'Only Focal Persons or Admins can create tasks.' };
  }

  const task = await prisma.task.create({
    data: {
      businessId,
      createdById: actor.id,
      assignedToId: data.assignedToId || null,
      serviceRequestId: data.serviceRequestId || null,
      title: data.title.trim(),
      description: data.description?.trim() || null,
      specialty: data.specialty,
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      status: 'TODO',
    },
  });

  if (data.assignedToId) {
    await createNotification({
      userId: data.assignedToId,
      businessId,
      title: `New task assigned: ${task.title}`,
      body: 'Open My Tasks to review details and upload deliverables.',
      link: '/team',
    });
  }

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    businessId,
    action: 'CREATED_TASK',
    entityType: 'Task',
    entityId: task.id,
  });

  revalidatePath(`/focal/businesses/${businessId}`);
  revalidatePath('/team');
  return { ok: true };
}

export async function createDeliverableAction(
  raw: Record<string, unknown>,
): Promise<{ ok: boolean; error?: string }> {
  const parsed = deliverableCreateSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid deliverable' };
  }

  const { actor } = await requireBusinessContext(parsed.data.businessId, {
    allowTeamMember: true,
  });
  if (actor.role === 'BUSINESS_OWNER') {
    return { ok: false, error: 'Only Kryzora staff upload deliverables.' };
  }

  const setting = await prisma.siteSetting.findUnique({ where: { id: 'default' } });
  const maxRounds = setting?.defaultRevisionRounds ?? 3;

  const deliverable = await prisma.deliverable.create({
    data: {
      businessId: parsed.data.businessId,
      serviceRequestId: parsed.data.serviceRequestId || null,
      taskId: parsed.data.taskId || null,
      uploadedById: actor.id,
      title: parsed.data.title,
      description: parsed.data.description || null,
      type: parsed.data.type,
      url: parsed.data.url,
      fileName: parsed.data.fileName || null,
      fileSize: parsed.data.fileSize ?? null,
      maxRevisionRounds: maxRounds,
      currentRound: 1,
      approvalStatus: 'PENDING',
    },
  });

  const biz = await prisma.businessProfile.findUnique({
    where: { id: parsed.data.businessId },
    select: { ownerId: true },
  });
  if (biz) {
    await createNotification({
      userId: biz.ownerId,
      businessId: parsed.data.businessId,
      title: `Deliverable ready: ${deliverable.title}`,
      body: 'Review and approve or request changes inside your Deliverables tab.',
      link: '/dashboard/deliverables',
      sendEmail: true,
    });
  }

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    businessId: parsed.data.businessId,
    action: 'UPLOADED_DELIVERABLE',
    entityType: 'Deliverable',
    entityId: deliverable.id,
  });

  revalidatePath(`/focal/businesses/${parsed.data.businessId}`);
  revalidatePath('/dashboard/deliverables');
  revalidatePath('/team');
  return { ok: true };
}

export async function createContentPostAction(
  raw: Record<string, unknown>,
): Promise<{ ok: boolean; error?: string }> {
  const parsed = contentPostSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid content post' };
  }

  const { actor } = await requireBusinessContext(parsed.data.businessId);
  if (actor.role === 'BUSINESS_OWNER') {
    return { ok: false, error: 'Staff manages content scheduling.' };
  }

  const post = await prisma.contentPost.create({
    data: {
      businessId: parsed.data.businessId,
      scheduledDate: new Date(parsed.data.scheduledDate),
      platform: parsed.data.platform,
      title: parsed.data.title,
      caption: parsed.data.caption,
      mediaUrl: parsed.data.mediaUrl || null,
      status: parsed.data.status,
      createdById: actor.id,
    },
  });

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    businessId: parsed.data.businessId,
    action: 'CREATED_CONTENT_POST',
    entityType: 'ContentPost',
    entityId: post.id,
  });

  revalidatePath(`/focal/businesses/${parsed.data.businessId}`);
  revalidatePath('/dashboard/content');
  return { ok: true };
}

export async function createAdCampaignAction(
  raw: Record<string, unknown>,
): Promise<{ ok: boolean; error?: string }> {
  const parsed = adCampaignSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid ad campaign' };
  }
  const { actor } = await requireBusinessContext(parsed.data.businessId);
  if (actor.role === 'BUSINESS_OWNER') {
    return { ok: false, error: 'Only staff can create campaigns.' };
  }

  const camp = await prisma.adCampaign.create({
    data: {
      businessId: parsed.data.businessId,
      name: parsed.data.name,
      objective: parsed.data.objective,
      budget: parsed.data.budget,
      startDate: new Date(parsed.data.startDate),
      endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : null,
      status: parsed.data.status,
      createdById: actor.id,
    },
  });

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    businessId: parsed.data.businessId,
    action: 'CREATED_AD_CAMPAIGN',
    entityType: 'AdCampaign',
    entityId: camp.id,
  });

  revalidatePath(`/focal/businesses/${parsed.data.businessId}`);
  revalidatePath('/dashboard/ads');
  return { ok: true };
}

export async function addAdMetricEntryAction(
  raw: Record<string, unknown>,
): Promise<{ ok: boolean; error?: string }> {
  const parsed = adMetricSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid ad metrics' };
  }
  const { actor } = await requireBusinessContext(parsed.data.businessId);
  if (actor.role === 'BUSINESS_OWNER') {
    return { ok: false, error: 'Only staff can log ad metrics.' };
  }

  const campaign = await prisma.adCampaign.findFirst({
    where: { id: parsed.data.campaignId, businessId: parsed.data.businessId },
  });
  if (!campaign) return { ok: false, error: 'Campaign not found.' };

  const entry = await prisma.adMetricEntry.create({
    data: {
      businessId: parsed.data.businessId,
      campaignId: campaign.id,
      entryDate: new Date(parsed.data.entryDate),
      spend: parsed.data.spend,
      reach: parsed.data.reach,
      clicks: parsed.data.clicks,
      messages: parsed.data.messages,
      orders: parsed.data.orders,
      notes: parsed.data.notes || null,
      recordedById: actor.id,
    },
  });

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    businessId: parsed.data.businessId,
    action: 'LOGGED_AD_METRICS',
    entityType: 'AdMetricEntry',
    entityId: entry.id,
  });

  revalidatePath(`/focal/businesses/${parsed.data.businessId}`);
  revalidatePath('/dashboard/ads');
  return { ok: true };
}

export async function createInvoiceAction(
  raw: Record<string, unknown>,
): Promise<{ ok: boolean; error?: string }> {
  const parsed = invoiceCreateSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid invoice' };
  }
  const { actor } = await requireBusinessContext(parsed.data.businessId);
  if (actor.role !== 'FOCAL_PERSON' && actor.role !== 'ADMIN') {
    return { ok: false, error: 'Only Focal Persons or Admins can issue invoices.' };
  }

  const num = `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const invoice = await prisma.invoice.create({
    data: {
      businessId: parsed.data.businessId,
      invoiceNumber: num,
      title: parsed.data.title,
      amount: parsed.data.amount,
      dueDate: new Date(parsed.data.dueDate),
      status: parsed.data.status,
      issuedAt: parsed.data.status === 'ISSUED' ? new Date() : null,
      createdById: actor.id,
    },
  });

  if (parsed.data.status === 'ISSUED') {
    const biz = await prisma.businessProfile.findUnique({
      where: { id: parsed.data.businessId },
      select: { ownerId: true },
    });
    if (biz) {
      await createNotification({
        userId: biz.ownerId,
        businessId: parsed.data.businessId,
        title: `Invoice issued: ${invoice.invoiceNumber}`,
        body: `${invoice.title} for PKR ${invoice.amount.toLocaleString()}.`,
        link: '/dashboard/billing',
        sendEmail: true,
      });
    }
  }

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    businessId: parsed.data.businessId,
    action: 'CREATED_INVOICE',
    entityType: 'Invoice',
    entityId: invoice.id,
  });

  revalidatePath(`/focal/businesses/${parsed.data.businessId}`);
  revalidatePath('/dashboard/billing');
  return { ok: true };
}

export async function confirmPaymentClaimAction(
  businessId: string,
  claimId: string,
  approve: boolean,
): Promise<{ ok: boolean; error?: string }> {
  const { actor } = await requireBusinessContext(businessId);
  if (actor.role !== 'FOCAL_PERSON' && actor.role !== 'ADMIN') {
    return { ok: false, error: 'Only staff can confirm payments.' };
  }

  const claim = await prisma.paymentClaim.findFirst({
    where: { id: claimId, businessId },
  });
  if (!claim) return { ok: false, error: 'Payment claim not found.' };

  await prisma.$transaction(async (tx) => {
    await tx.paymentClaim.update({
      where: { id: claim.id },
      data: {
        status: approve ? 'CONFIRMED' : 'REJECTED',
        reviewedById: actor.id,
        reviewedAt: new Date(),
      },
    });
    if (approve) {
      await tx.invoice.update({
        where: { id: claim.invoiceId },
        data: { status: 'PAID', paidAt: new Date() },
      });
    }
  });

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    businessId,
    action: approve ? 'CONFIRMED_PAYMENT' : 'REJECTED_PAYMENT_CLAIM',
    entityType: 'PaymentClaim',
    entityId: claim.id,
  });

  revalidatePath(`/focal/businesses/${businessId}`);
  revalidatePath('/dashboard/billing');
  return { ok: true };
}

export async function postWeeklySummaryAction(
  businessId: string,
  data: { summary: string; highlightsText: string; nextWeekFocus?: string },
): Promise<{ ok: boolean; error?: string }> {
  const { actor } = await requireBusinessContext(businessId);
  if (actor.role !== 'FOCAL_PERSON' && actor.role !== 'ADMIN') {
    return { ok: false, error: 'Only Focal Persons can post weekly updates.' };
  }

  const highlights = data.highlightsText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const update = await prisma.weeklyUpdate.create({
    data: {
      businessId,
      authorId: actor.id,
      summary: data.summary.trim(),
      highlights,
      nextWeekFocus: data.nextWeekFocus?.trim() || null,
      weekOf: new Date(),
    },
  });

  const biz = await prisma.businessProfile.findUnique({
    where: { id: businessId },
    select: { ownerId: true },
  });
  if (biz) {
    await createNotification({
      userId: biz.ownerId,
      businessId,
      title: 'New weekly progress summary',
      body: data.summary.slice(0, 120),
      link: '/dashboard',
    });
  }

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    businessId,
    action: 'POSTED_WEEKLY_UPDATE',
    entityType: 'WeeklyUpdate',
    entityId: update.id,
  });

  revalidatePath(`/focal/businesses/${businessId}`);
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function updateCallbackStatusAction(
  businessId: string,
  callbackId: string,
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED',
): Promise<{ ok: boolean; error?: string }> {
  const { actor } = await requireBusinessContext(businessId);
  await prisma.callbackRequest.updateMany({
    where: { id: callbackId, businessId },
    data: { status, handledById: actor.id },
  });
  revalidatePath('/focal/queue');
  revalidatePath('/dashboard/messages');
  return { ok: true };
}

// ==================== TEAM MEMBER ACTIONS ====================

export async function updateTaskStatusAction(
  taskId: string,
  status: TaskStatus,
): Promise<{ ok: boolean; error?: string }> {
  const actor = await requireActionActor(['TEAM_MEMBER', 'FOCAL_PERSON', 'ADMIN']);
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) return { ok: false, error: 'Task not found.' };

  if (
    actor.role === 'TEAM_MEMBER' &&
    task.assignedToId !== actor.id &&
    task.specialty !== actor.specialty
  ) {
    return { ok: false, error: 'Not authorized for this task.' };
  }

  await prisma.task.update({
    where: { id: task.id },
    data: { status, assignedToId: task.assignedToId ?? actor.id },
  });

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    businessId: task.businessId,
    action: 'UPDATED_TASK_STATUS',
    entityType: 'Task',
    entityId: task.id,
    metadata: { status },
  });

  revalidatePath('/team');
  revalidatePath(`/focal/businesses/${task.businessId}`);
  return { ok: true };
}

export async function addTaskCommentAction(
  taskId: string,
  body: string,
): Promise<{ ok: boolean; error?: string }> {
  const actor = await requireActionActor(['TEAM_MEMBER', 'FOCAL_PERSON', 'ADMIN']);
  if (!body.trim()) return { ok: false, error: 'Comment cannot be empty.' };

  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) return { ok: false, error: 'Task not found.' };

  await prisma.taskComment.create({
    data: {
      businessId: task.businessId,
      taskId: task.id,
      authorId: actor.id,
      body: body.trim(),
    },
  });

  revalidatePath('/team');
  revalidatePath(`/focal/businesses/${task.businessId}`);
  return { ok: true };
}

// ==================== ADMIN ACTIONS ====================

export async function reassignFocalPersonAction(
  businessId: string,
  focalPersonId: string,
): Promise<{ ok: boolean; error?: string }> {
  const actor = await requireActionActor(['ADMIN']);

  const focal = await prisma.user.findFirst({
    where: { id: focalPersonId, role: 'FOCAL_PERSON', status: 'ACTIVE' },
  });
  if (!focal) return { ok: false, error: 'Selected Focal Person is unavailable.' };

  await prisma.focalAssignment.upsert({
    where: { businessId },
    update: { focalPersonId: focal.id, assignedById: actor.id },
    create: { businessId, focalPersonId: focal.id, assignedById: actor.id },
  });

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    businessId,
    action: 'REASSIGNED_FOCAL_PERSON',
    entityType: 'FocalAssignment',
    entityId: businessId,
    metadata: { focalPersonId: focal.id, focalPersonName: focal.name },
  });

  revalidatePath('/admin/businesses');
  revalidatePath('/focal');
  return { ok: true };
}

export async function setUserAccountStatusAction(
  userId: string,
  status: 'ACTIVE' | 'RESTRICTED' | 'BLOCKED',
  reason?: string,
): Promise<{ ok: boolean; error?: string }> {
  const actor = await requireActionActor(['ADMIN']);
  if ((status === 'RESTRICTED' || status === 'BLOCKED') && !reason?.trim()) {
    return { ok: false, error: 'A reason is required when restricting or blocking an account.' };
  }
  if (userId === actor.id && status !== 'ACTIVE') {
    return { ok: false, error: 'You cannot restrict or block your own Admin account.' };
  }

  const target = await prisma.user.update({
    where: { id: userId },
    data: {
      status,
      statusReason: status === 'ACTIVE' ? null : reason?.trim() || null,
    },
    include: { businessProfile: { select: { id: true } } },
  });

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    businessId: target.businessProfile?.id ?? null,
    action: `SET_USER_STATUS_${status}`,
    entityType: 'User',
    entityId: target.id,
    metadata: { reason: reason ?? null },
  });

  revalidatePath('/admin/businesses');
  revalidatePath('/admin/staff');
  return { ok: true };
}

export async function createStaffUserAction(data: {
  name: string;
  email: string;
  password: string;
  role: 'FOCAL_PERSON' | 'TEAM_MEMBER';
  specialty?: TeamSpecialty;
}): Promise<{ ok: boolean; error?: string }> {
  const actor = await requireActionActor(['ADMIN']);
  const email = data.email.trim().toLowerCase();
  if (!email || data.password.length < 8) {
    return { ok: false, error: 'Valid email and 8+ character password are required.' };
  }

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return { ok: false, error: 'Email already exists.' };

  const passwordHash = await bcrypt.hash(data.password, 12);
  const created = await prisma.user.create({
    data: {
      name: data.name.trim(),
      email,
      passwordHash,
      role: data.role as Role,
      specialty: data.role === 'TEAM_MEMBER' ? data.specialty ?? 'DESIGNER' : null,
      status: 'ACTIVE',
    },
  });

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'CREATED_STAFF_ACCOUNT',
    entityType: 'User',
    entityId: created.id,
    metadata: { role: data.role, specialty: data.specialty ?? null },
  });

  revalidatePath('/admin/staff');
  return { ok: true };
}

export async function upsertServiceAction(data: {
  id?: string;
  slug: string;
  nameEn: string;
  nameUr: string;
  descriptionEn: string;
  descriptionUr: string;
  typicalTimeline: string;
  defaultPriceNote: string;
  sortOrder: number;
  active: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const actor = await requireActionActor(['ADMIN']);

  if (data.id) {
    await prisma.service.update({
      where: { id: data.id },
      data: {
        nameEn: data.nameEn,
        nameUr: data.nameUr,
        descriptionEn: data.descriptionEn,
        descriptionUr: data.descriptionUr,
        typicalTimeline: data.typicalTimeline,
        defaultPriceNote: data.defaultPriceNote,
        sortOrder: data.sortOrder,
        active: data.active,
      },
    });
  } else {
    await prisma.service.create({
      data: {
        slug: data.slug.trim().toLowerCase(),
        nameEn: data.nameEn,
        nameUr: data.nameUr || data.nameEn,
        descriptionEn: data.descriptionEn,
        descriptionUr: data.descriptionUr || data.descriptionEn,
        typicalTimeline: data.typicalTimeline,
        defaultPriceNote: data.defaultPriceNote,
        sortOrder: data.sortOrder,
        active: data.active,
      },
    });
  }

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: data.id ? 'UPDATED_SERVICE' : 'CREATED_SERVICE',
    entityType: 'Service',
    entityId: data.id,
  });

  revalidatePath('/admin/catalog');
  revalidatePath('/services');
  return { ok: true };
}

export async function updatePackageAction(data: {
  id: string;
  priceMonthly: number;
  descriptionEn: string;
  active: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const actor = await requireActionActor(['ADMIN']);
  await prisma.package.update({
    where: { id: data.id },
    data: {
      priceMonthly: data.priceMonthly,
      descriptionEn: data.descriptionEn,
      active: data.active,
    },
  });
  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'UPDATED_PACKAGE',
    entityType: 'Package',
    entityId: data.id,
  });
  revalidatePath('/admin/catalog');
  revalidatePath('/packages');
  return { ok: true };
}

export async function resolveInboxItemAction(
  type: 'contact' | 'feedback',
  id: string,
  status: 'OPEN' | 'RESOLVED',
): Promise<void> {
  const actor = await requireActionActor(['ADMIN']);
  if (type === 'contact') {
    await prisma.contactMessage.update({
      where: { id },
      data: {
        status,
        resolvedById: status === 'RESOLVED' ? actor.id : null,
        resolvedAt: status === 'RESOLVED' ? new Date() : null,
      },
    });
  } else {
    await prisma.feedback.update({
      where: { id },
      data: {
        status,
        resolvedById: status === 'RESOLVED' ? actor.id : null,
        resolvedAt: status === 'RESOLVED' ? new Date() : null,
      },
    });
  }
  revalidatePath('/admin/inboxes');
}

export async function updateSiteSettingsAction(data: {
  publicWhatsapp: string;
  publicEmail: string;
  showPublicContact: boolean;
  paymentInstructions: string;
  defaultRevisionRounds: number;
}): Promise<{ ok: boolean; error?: string }> {
  const actor = await requireActionActor(['ADMIN']);
  await prisma.siteSetting.upsert({
    where: { id: 'default' },
    update: {
      publicWhatsapp: data.publicWhatsapp.trim() || null,
      publicEmail: data.publicEmail.trim() || null,
      showPublicContact: data.showPublicContact,
      paymentInstructions: data.paymentInstructions.trim(),
      defaultRevisionRounds: Math.max(1, Math.min(10, data.defaultRevisionRounds)),
      updatedById: actor.id,
    },
    create: {
      id: 'default',
      publicWhatsapp: data.publicWhatsapp.trim() || null,
      publicEmail: data.publicEmail.trim() || null,
      showPublicContact: data.showPublicContact,
      paymentInstructions: data.paymentInstructions.trim(),
      defaultRevisionRounds: Math.max(1, Math.min(10, data.defaultRevisionRounds)),
      updatedById: actor.id,
    },
  });

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'UPDATED_SITE_SETTINGS',
    entityType: 'SiteSetting',
    entityId: 'default',
  });

  revalidatePath('/admin/settings');
  revalidatePath('/contact');
  revalidatePath('/dashboard/billing');
  return { ok: true };
}
