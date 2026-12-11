import { prisma } from '@/lib/prisma';
import { requireOwnerWorkspace } from '@/lib/owner-context';
import { MessagesClient } from '@/components/dashboard/messages-client';

export const dynamic = 'force-dynamic';

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ callback?: string }>;
}) {
  const { user, business } = await requireOwnerWorkspace();
  const sp = await searchParams;

  const thread = await prisma.messageThread.upsert({
    where: { businessId: business.id },
    update: {},
    create: { businessId: business.id },
  });

  const [messages, callbacks] = await Promise.all([
    prisma.message.findMany({
      where: { threadId: thread.id, businessId: business.id },
      orderBy: { createdAt: 'asc' },
      take: 100,
      include: { sender: { select: { id: true, name: true, role: true } } },
    }),
    prisma.callbackRequest.findMany({
      where: { businessId: business.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
  ]);

  await prisma.message.updateMany({
    where: { threadId: thread.id, businessId: business.id, readByOwner: false },
    data: { readByOwner: true },
  });

  return (
    <MessagesClient
      businessId={business.id}
      currentUserId={user.id}
      focalPersonName={business.focalAssignment?.focalPerson.name ?? 'Kryzora Focal Person'}
      openCallbackOnLoad={sp.callback === '1'}
      initialMessages={messages.map((m) => ({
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
      }))}
      callbacks={callbacks.map((c) => ({
        id: c.id,
        preferredDay: c.preferredDay,
        preferredTimeSlot: c.preferredTimeSlot,
        topic: c.topic,
        status: c.status,
        createdAt: c.createdAt.toISOString(),
      }))}
    />
  );
}
