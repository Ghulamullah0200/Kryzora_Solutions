import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireBusinessContext } from '@/lib/auth-helpers';
import { AuthorizationError } from '@/lib/permissions';
import { messageSendSchema } from '@/lib/validation';
import { checkRateLimit } from '@/lib/ratelimit';
import { createNotification } from '@/lib/notifications';
import { recordAuditLog } from '@/lib/audit';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get('businessId');
    if (!businessId) {
      return NextResponse.json({ error: 'businessId is required' }, { status: 400 });
    }

    const { actor } = await requireBusinessContext(businessId, { allowRestricted: true });

    const thread = await prisma.messageThread.upsert({
      where: { businessId },
      update: {},
      create: { businessId },
    });

    const messages = await prisma.message.findMany({
      where: { threadId: thread.id, businessId },
      orderBy: { createdAt: 'asc' },
      take: 100,
      include: {
        sender: { select: { id: true, name: true, role: true } },
      },
    });

    // Mark messages as read for viewer role
    if (actor.role === 'BUSINESS_OWNER') {
      await prisma.message.updateMany({
        where: { threadId: thread.id, businessId, readByOwner: false },
        data: { readByOwner: true },
      });
    } else if (actor.role === 'FOCAL_PERSON' || actor.role === 'ADMIN') {
      await prisma.message.updateMany({
        where: { threadId: thread.id, businessId, readByStaff: false },
        data: { readByStaff: true },
      });
    }

    return NextResponse.json({
      messages: messages.map((m) => ({
        id: m.id,
        businessId: m.businessId,
        threadId: m.threadId,
        senderId: m.senderId,
        senderName: m.sender.name,
        senderRole: m.sender.role,
        body: m.body,
        attachmentUrl: m.attachmentUrl,
        attachmentName: m.attachmentName,
        readByOwner: m.readByOwner,
        readByStaff: m.readByStaff,
        createdAt: m.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    return NextResponse.json({ error: 'Failed to load messages' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = messageSendSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid message payload' },
        { status: 400 },
      );
    }

    const { businessId, body, attachmentUrl, attachmentName } = parsed.data;
    const { actor, isManagingOnBehalf } = await requireBusinessContext(businessId, {
      allowRestricted: true,
    });

    const rl = await checkRateLimit({
      key: `message:${actor.id}`,
      limit: 30,
      windowSeconds: 60,
    });
    if (!rl.success) {
      return NextResponse.json({ error: 'Too many messages. Wait a moment.' }, { status: 429 });
    }

    const isOwner = actor.role === 'BUSINESS_OWNER';

    const message = await prisma.$transaction(async (tx) => {
      const thread = await tx.messageThread.upsert({
        where: { businessId },
        update: { lastMessageAt: new Date() },
        create: { businessId, lastMessageAt: new Date() },
      });

      return tx.message.create({
        data: {
          businessId,
          threadId: thread.id,
          senderId: actor.id,
          body,
          attachmentUrl: attachmentUrl || null,
          attachmentName: attachmentName || null,
          readByOwner: isOwner,
          readByStaff: !isOwner,
        },
        include: {
          sender: { select: { id: true, name: true, role: true } },
        },
      });
    });

    const biz = await prisma.businessProfile.findUnique({
      where: { id: businessId },
      select: {
        ownerId: true,
        businessName: true,
        focalAssignment: { select: { focalPersonId: true } },
      },
    });

    if (biz) {
      const recipientId = isOwner ? biz.focalAssignment?.focalPersonId : biz.ownerId;
      if (recipientId) {
        await createNotification({
          userId: recipientId,
          businessId,
          title: `New message (${biz.businessName})`,
          body: body.slice(0, 120),
          link: isOwner ? `/focal/businesses/${businessId}?tab=messages` : '/dashboard/messages',
        });
      }
    }

    if (isManagingOnBehalf) {
      await recordAuditLog({
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        businessId,
        action: 'SENT_MESSAGE_TO_OWNER',
        entityType: 'Message',
        entityId: message.id,
      });
    }

    return NextResponse.json({
      message: {
        id: message.id,
        businessId: message.businessId,
        threadId: message.threadId,
        senderId: message.senderId,
        senderName: message.sender.name,
        senderRole: message.sender.role,
        body: message.body,
        attachmentUrl: message.attachmentUrl,
        attachmentName: message.attachmentName,
        readByOwner: message.readByOwner,
        readByStaff: message.readByStaff,
        createdAt: message.createdAt.toISOString(),
      },
    });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    return NextResponse.json({ error: 'Failed to send message' }, { status: 500 });
  }
}
