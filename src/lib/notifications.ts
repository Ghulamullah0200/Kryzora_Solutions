import { prisma } from './prisma';
import { sendTransactionalEmail } from './email';

export async function createNotification(params: {
  userId: string;
  businessId?: string | null;
  title: string;
  body: string;
  link?: string | null;
  sendEmail?: boolean;
}) {
  const user = await prisma.user.findUnique({
    where: { id: params.userId },
    select: { email: true, emailNotifications: true },
  });

  let emailSent = false;
  if (params.sendEmail && user?.email && user.emailNotifications) {
    const res = await sendTransactionalEmail({
      to: user.email,
      subject: params.title,
      text: `${params.body}${params.link ? `\n\nOpen in Kryzora Hub: ${process.env.NEXT_PUBLIC_APP_URL ?? ''}${params.link}` : ''}`,
    });
    emailSent = res.sent;
  }

  return prisma.notification.create({
    data: {
      userId: params.userId,
      businessId: params.businessId ?? null,
      title: params.title,
      body: params.body,
      link: params.link ?? null,
      emailSent,
    },
  });
}
