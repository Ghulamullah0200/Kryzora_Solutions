'use server';

import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireActionActor, requireBusinessContext } from '@/lib/auth-helpers';
import { createNotification } from '@/lib/notifications';
import { recordAuditLog } from '@/lib/audit';
import { checkRateLimit } from '@/lib/ratelimit';
import {
  callbackRequestSchema,
  deliverableDecisionSchema,
  feedbackSchema,
  orderRecordSchema,
  paymentClaimSchema,
  productSchema,
  quoteRespondSchema,
  serviceRequestSchema,
  supplierSchema,
} from '@/lib/validation';

export async function createServiceRequestAction(
  businessId: string,
  raw: Record<string, unknown>,
): Promise<{ ok: boolean; error?: string; requestId?: string }> {
  const { actor, isManagingOnBehalf } = await requireBusinessContext(businessId);
  const parsed = serviceRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid request details' };
  }

  const service = await prisma.service.findUnique({
    where: { id: parsed.data.serviceId },
    select: { id: true, nameEn: true, active: true },
  });
  if (!service || !service.active) {
    return { ok: false, error: 'Selected service is unavailable.' };
  }

  const links = (parsed.data.referenceLinks ?? '')
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const created = await prisma.$transaction(async (tx) => {
    const req = await tx.serviceRequest.create({
      data: {
        businessId,
        serviceId: service.id,
        requestedById: actor.id,
        goal: parsed.data.goal,
        notes: parsed.data.notes || null,
        referenceLinks: links,
        preferredStartDate: parsed.data.preferredStartDate
          ? new Date(parsed.data.preferredStartDate)
          : null,
        stage: 'REQUESTED',
      },
    });

    await tx.requestStageHistory.create({
      data: {
        businessId,
        serviceRequestId: req.id,
        fromStage: null,
        toStage: 'REQUESTED',
        changedById: actor.id,
        note: 'Service requested',
      },
    });

    return req;
  });

  const biz = await prisma.businessProfile.findUnique({
    where: { id: businessId },
    select: {
      businessName: true,
      focalAssignment: { select: { focalPersonId: true } },
    },
  });

  if (biz?.focalAssignment?.focalPersonId) {
    await createNotification({
      userId: biz.focalAssignment.focalPersonId,
      businessId,
      title: `New service request: ${service.nameEn}`,
      body: `${biz.businessName} requested ${service.nameEn}.`,
      link: `/focal/businesses/${businessId}`,
    });
  }

  if (isManagingOnBehalf) {
    await recordAuditLog({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      businessId,
      action: 'CREATED_SERVICE_REQUEST_ON_BEHALF',
      entityType: 'ServiceRequest',
      entityId: created.id,
    });
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/services');
  revalidatePath(`/focal/businesses/${businessId}`);
  return { ok: true, requestId: created.id };
}

export async function respondToQuoteAction(
  businessId: string,
  raw: Record<string, unknown>,
): Promise<{ ok: boolean; error?: string }> {
  const { actor } = await requireBusinessContext(businessId);
  const parsed = quoteRespondSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid quote response' };
  }

  const quote = await prisma.quote.findFirst({
    where: { id: parsed.data.quoteId, businessId },
    include: { serviceRequest: { include: { service: { select: { nameEn: true } } } } },
  });
  if (!quote) {
    return { ok: false, error: 'Quote not found.' };
  }
  if (quote.status !== 'PENDING') {
    return { ok: false, error: 'This quote has already been responded to.' };
  }

  const nextStage = parsed.data.decision === 'ACCEPTED' ? 'APPROVED' : 'REQUESTED';

  await prisma.$transaction(async (tx) => {
    await tx.quote.update({
      where: { id: quote.id },
      data: {
        status: parsed.data.decision,
        ownerComment: parsed.data.comment || null,
        respondedAt: new Date(),
      },
    });

    await tx.serviceRequest.update({
      where: { id: quote.serviceRequestId },
      data: { stage: nextStage },
    });

    await tx.requestStageHistory.create({
      data: {
        businessId,
        serviceRequestId: quote.serviceRequestId,
        fromStage: quote.serviceRequest.stage,
        toStage: nextStage,
        changedById: actor.id,
        note: `Quote ${parsed.data.decision.toLowerCase()}`,
      },
    });
  });

  const assignment = await prisma.focalAssignment.findUnique({
    where: { businessId },
    select: { focalPersonId: true },
  });
  if (assignment) {
    await createNotification({
      userId: assignment.focalPersonId,
      businessId,
      title: `Quote ${parsed.data.decision.toLowerCase()}: ${quote.serviceRequest.service.nameEn}`,
      body: parsed.data.comment || 'Owner responded to your quote.',
      link: `/focal/businesses/${businessId}`,
    });
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/services');
  revalidatePath(`/focal/businesses/${businessId}`);
  return { ok: true };
}

export async function decideDeliverableAction(
  businessId: string,
  raw: Record<string, unknown>,
): Promise<{ ok: boolean; error?: string }> {
  const { actor } = await requireBusinessContext(businessId);
  const parsed = deliverableDecisionSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid approval decision' };
  }

  const deliverable = await prisma.deliverable.findFirst({
    where: { id: parsed.data.deliverableId, businessId },
  });
  if (!deliverable) {
    return { ok: false, error: 'Deliverable not found.' };
  }

  const isChangeRequest = parsed.data.decision === 'CHANGES_REQUESTED';
  if (isChangeRequest && deliverable.currentRound >= deliverable.maxRevisionRounds) {
    return {
      ok: false,
      error: `All ${deliverable.maxRevisionRounds} free revision rounds have been used. Message your Focal Person for extra revisions.`,
    };
  }

  await prisma.$transaction(async (tx) => {
    await tx.approvalRound.create({
      data: {
        businessId,
        deliverableId: deliverable.id,
        roundNumber: deliverable.currentRound,
        decision: parsed.data.decision,
        comment: parsed.data.comment || null,
        decidedById: actor.id,
      },
    });

    await tx.deliverable.update({
      where: { id: deliverable.id },
      data: {
        approvalStatus: parsed.data.decision,
        currentRound: isChangeRequest ? deliverable.currentRound + 1 : deliverable.currentRound,
      },
    });

    if (deliverable.serviceRequestId && parsed.data.decision === 'APPROVED') {
      const req = await tx.serviceRequest.findUnique({
        where: { id: deliverable.serviceRequestId },
      });
      if (req && req.stage === 'IN_REVIEW') {
        await tx.serviceRequest.update({
          where: { id: req.id },
          data: { stage: 'DELIVERED' },
        });
        await tx.requestStageHistory.create({
          data: {
            businessId,
            serviceRequestId: req.id,
            fromStage: 'IN_REVIEW',
            toStage: 'DELIVERED',
            changedById: actor.id,
            note: 'Deliverable approved by business owner',
          },
        });
      }
    }
  });

  const assignment = await prisma.focalAssignment.findUnique({
    where: { businessId },
    select: { focalPersonId: true },
  });
  if (assignment) {
    await createNotification({
      userId: assignment.focalPersonId,
      businessId,
      title:
        parsed.data.decision === 'APPROVED'
          ? `Deliverable approved: ${deliverable.title}`
          : `Changes requested: ${deliverable.title}`,
      body: parsed.data.comment || 'Owner submitted a deliverable decision.',
      link: `/focal/businesses/${businessId}`,
    });
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/deliverables');
  revalidatePath('/dashboard/services');
  return { ok: true };
}

export async function createCallbackRequestAction(
  businessId: string,
  raw: Record<string, unknown>,
): Promise<{ ok: boolean; error?: string }> {
  const { actor } = await requireBusinessContext(businessId, { allowRestricted: true });
  const parsed = callbackRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid callback request' };
  }

  const rl = await checkRateLimit({
    key: `callback:${actor.id}`,
    limit: 5,
    windowSeconds: 3600,
  });
  if (!rl.success) {
    return { ok: false, error: 'Too many callback requests. Please wait before submitting another.' };
  }

  await prisma.callbackRequest.create({
    data: {
      businessId,
      requestedById: actor.id,
      preferredDay: parsed.data.preferredDay,
      preferredTimeSlot: parsed.data.preferredTimeSlot,
      topic: parsed.data.topic,
      status: 'PENDING',
    },
  });

  const assignment = await prisma.focalAssignment.findUnique({
    where: { businessId },
    select: { focalPersonId: true },
  });
  if (assignment) {
    await createNotification({
      userId: assignment.focalPersonId,
      businessId,
      title: 'New callback request',
      body: `${parsed.data.preferredDay} (${parsed.data.preferredTimeSlot}): ${parsed.data.topic}`,
      link: '/focal/queue',
    });
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/messages');
  revalidatePath('/focal/queue');
  return { ok: true };
}

export async function approveContentPostAction(
  businessId: string,
  postId: string,
  approved: boolean,
  comment?: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireBusinessContext(businessId);
  const post = await prisma.contentPost.findFirst({ where: { id: postId, businessId } });
  if (!post) return { ok: false, error: 'Post not found.' };

  await prisma.contentPost.update({
    where: { id: post.id },
    data: {
      ownerApproved: approved,
      ownerComment: comment || null,
      status: approved ? 'SCHEDULED' : 'DRAFT',
    },
  });

  revalidatePath('/dashboard/content');
  revalidatePath(`/focal/businesses/${businessId}`);
  return { ok: true };
}

export async function upsertProductAction(
  businessId: string,
  raw: Record<string, unknown>,
  productId?: string,
): Promise<{ ok: boolean; error?: string }> {
  const { actor, isManagingOnBehalf } = await requireBusinessContext(businessId);
  const parsed = productSchema.safeParse({ ...raw, businessId });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid product details' };
  }

  if (productId) {
    const existing = await prisma.product.findFirst({ where: { id: productId, businessId } });
    if (!existing) return { ok: false, error: 'Product not found.' };
    await prisma.product.update({
      where: { id: existing.id },
      data: {
        name: parsed.data.name,
        sku: parsed.data.sku || null,
        price: parsed.data.price,
        cost: parsed.data.cost,
        photoStatus: parsed.data.photoStatus,
        photoUrl: parsed.data.photoUrl || null,
        evaluationNotes: parsed.data.evaluationNotes ?? existing.evaluationNotes,
        ...(isManagingOnBehalf && parsed.data.evaluationNotes
          ? { evaluatedById: actor.id, evaluatedAt: new Date() }
          : {}),
      },
    });
  } else {
    await prisma.product.create({
      data: {
        businessId,
        name: parsed.data.name,
        sku: parsed.data.sku || null,
        price: parsed.data.price,
        cost: parsed.data.cost,
        photoStatus: parsed.data.photoStatus,
        photoUrl: parsed.data.photoUrl || null,
        evaluationNotes: parsed.data.evaluationNotes || null,
        evaluatedById: isManagingOnBehalf && parsed.data.evaluationNotes ? actor.id : null,
        evaluatedAt: isManagingOnBehalf && parsed.data.evaluationNotes ? new Date() : null,
      },
    });
  }

  if (isManagingOnBehalf) {
    await recordAuditLog({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      businessId,
      action: productId ? 'UPDATED_PRODUCT' : 'CREATED_PRODUCT',
      entityType: 'Product',
      entityId: productId,
    });
  }

  revalidatePath('/dashboard/products');
  revalidatePath(`/focal/businesses/${businessId}`);
  return { ok: true };
}

export async function createOrderRecordAction(
  businessId: string,
  raw: Record<string, unknown>,
): Promise<{ ok: boolean; error?: string }> {
  const { actor, isManagingOnBehalf } = await requireBusinessContext(businessId);
  const parsed = orderRecordSchema.safeParse({ ...raw, businessId });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid order details' };
  }

  const order = await prisma.orderRecord.create({
    data: {
      businessId,
      orderRef: parsed.data.orderRef,
      customerFirstName: parsed.data.customerFirstName,
      city: parsed.data.city,
      itemsSummary: parsed.data.itemsSummary,
      amount: parsed.data.amount,
      isCod: parsed.data.isCod,
      courier: parsed.data.courier || null,
      trackingNumber: parsed.data.trackingNumber || null,
      status: parsed.data.status,
      orderDate: parsed.data.orderDate ? new Date(parsed.data.orderDate) : new Date(),
      createdById: actor.id,
    },
  });

  if (isManagingOnBehalf) {
    await recordAuditLog({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      businessId,
      action: 'CREATED_ORDER_RECORD',
      entityType: 'OrderRecord',
      entityId: order.id,
    });
  }

  revalidatePath('/dashboard/orders');
  revalidatePath(`/focal/businesses/${businessId}`);
  return { ok: true };
}

export async function updateOrderStatusAction(
  businessId: string,
  orderId: string,
  status: 'PLACED' | 'PACKED' | 'DISPATCHED' | 'DELIVERED' | 'RETURNED',
): Promise<{ ok: boolean; error?: string }> {
  const { actor, isManagingOnBehalf } = await requireBusinessContext(businessId);
  const order = await prisma.orderRecord.findFirst({ where: { id: orderId, businessId } });
  if (!order) return { ok: false, error: 'Order not found.' };

  await prisma.orderRecord.update({
    where: { id: order.id },
    data: { status },
  });

  if (isManagingOnBehalf) {
    await recordAuditLog({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      businessId,
      action: 'UPDATED_ORDER_STATUS',
      entityType: 'OrderRecord',
      entityId: order.id,
      metadata: { status },
    });
  }

  revalidatePath('/dashboard/orders');
  return { ok: true };
}

export async function upsertSupplierAction(
  businessId: string,
  raw: Record<string, unknown>,
  supplierId?: string,
): Promise<{ ok: boolean; error?: string }> {
  const { actor, isManagingOnBehalf } = await requireBusinessContext(businessId);
  const parsed = supplierSchema.safeParse({ ...raw, businessId });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid supplier details' };
  }

  if (supplierId) {
    const existing = await prisma.supplier.findFirst({ where: { id: supplierId, businessId } });
    if (!existing) return { ok: false, error: 'Supplier not found.' };
    await prisma.supplier.update({
      where: { id: existing.id },
      data: {
        name: parsed.data.name,
        item: parsed.data.item,
        price: parsed.data.price,
        unit: parsed.data.unit,
        leadTime: parsed.data.leadTime,
        reliabilityScore: parsed.data.reliabilityScore,
        status: parsed.data.status,
        notes: parsed.data.notes || null,
        lastUpdatedById: actor.id,
        lastUpdatedName: actor.name,
      },
    });
  } else {
    await prisma.supplier.create({
      data: {
        businessId,
        name: parsed.data.name,
        item: parsed.data.item,
        price: parsed.data.price,
        unit: parsed.data.unit,
        leadTime: parsed.data.leadTime,
        reliabilityScore: parsed.data.reliabilityScore,
        status: parsed.data.status,
        notes: parsed.data.notes || null,
        lastUpdatedById: actor.id,
        lastUpdatedName: actor.name,
      },
    });
  }

  if (isManagingOnBehalf) {
    await recordAuditLog({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      businessId,
      action: supplierId ? 'UPDATED_SUPPLIER' : 'CREATED_SUPPLIER',
      entityType: 'Supplier',
      entityId: supplierId,
    });
  }

  revalidatePath('/dashboard/suppliers');
  revalidatePath(`/focal/businesses/${businessId}`);
  return { ok: true };
}

export async function submitPaymentClaimAction(
  businessId: string,
  raw: Record<string, unknown>,
): Promise<{ ok: boolean; error?: string }> {
  const { actor } = await requireBusinessContext(businessId, { allowRestricted: true });
  const parsed = paymentClaimSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid payment claim' };
  }

  const invoice = await prisma.invoice.findFirst({
    where: { id: parsed.data.invoiceId, businessId },
  });
  if (!invoice) return { ok: false, error: 'Invoice not found.' };
  if (invoice.status === 'PAID') return { ok: false, error: 'Invoice is already marked paid.' };

  await prisma.paymentClaim.create({
    data: {
      businessId,
      invoiceId: invoice.id,
      submittedById: actor.id,
      amount: parsed.data.amount,
      referenceNote: parsed.data.referenceNote,
      proofUrl: parsed.data.proofUrl || null,
      status: 'PENDING',
    },
  });

  const assignment = await prisma.focalAssignment.findUnique({
    where: { businessId },
    select: { focalPersonId: true },
  });
  if (assignment) {
    await createNotification({
      userId: assignment.focalPersonId,
      businessId,
      title: `Payment claim submitted: ${invoice.invoiceNumber}`,
      body: `Owner submitted payment confirmation (${invoice.currency} ${parsed.data.amount.toLocaleString()}).`,
      link: `/focal/businesses/${businessId}`,
    });
  }

  revalidatePath('/dashboard/billing');
  return { ok: true };
}

export async function markNotificationReadAction(notificationId: string): Promise<void> {
  const actor = await requireActionActor();
  await prisma.notification.updateMany({
    where: { id: notificationId, userId: actor.id },
    data: { read: true },
  });
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/notifications');
}

export async function updateSettingsAction(
  businessId: string,
  data: {
    businessName: string;
    city: string;
    instagramHandle: string;
    whatsappInfo: string;
    websiteUrl: string;
    preferredContactTime: string;
    emailNotifications: boolean;
  },
): Promise<{ ok: boolean; error?: string }> {
  const { actor } = await requireBusinessContext(businessId, { allowRestricted: true });

  await prisma.$transaction([
    prisma.businessProfile.update({
      where: { id: businessId },
      data: {
        businessName: data.businessName.trim() || 'My Business',
        city: data.city.trim(),
        instagramHandle: data.instagramHandle.trim() || null,
        whatsappInfo: data.whatsappInfo.trim() || null,
        websiteUrl: data.websiteUrl.trim() || null,
        preferredContactTime: data.preferredContactTime.trim() || null,
      },
    }),
    prisma.user.update({
      where: { id: actor.id },
      data: { emailNotifications: data.emailNotifications },
    }),
  ]);

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/settings');
  return { ok: true };
}

export async function changePasswordAction(data: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ ok: boolean; error?: string }> {
  const actor = await requireActionActor();
  if (data.newPassword.length < 8) {
    return { ok: false, error: 'New password must be at least 8 characters.' };
  }

  const user = await prisma.user.findUnique({ where: { id: actor.id } });
  if (!user) return { ok: false, error: 'User not found.' };

  const valid = await bcrypt.compare(data.currentPassword, user.passwordHash);
  if (!valid) return { ok: false, error: 'Current password is incorrect.' };

  const passwordHash = await bcrypt.hash(data.newPassword, 12);
  await prisma.user.update({
    where: { id: actor.id },
    data: { passwordHash },
  });

  return { ok: true };
}

export async function submitFeedbackAction(
  businessId: string,
  raw: Record<string, unknown>,
): Promise<{ ok: boolean; error?: string }> {
  const { actor } = await requireBusinessContext(businessId, { allowRestricted: true });
  const parsed = feedbackSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid feedback' };
  }

  await prisma.feedback.create({
    data: {
      businessId,
      userId: actor.id,
      rating: parsed.data.rating,
      category: parsed.data.category,
      message: parsed.data.message,
      status: 'OPEN',
    },
  });

  revalidatePath('/dashboard/settings');
  revalidatePath('/admin/inboxes');
  return { ok: true };
}
