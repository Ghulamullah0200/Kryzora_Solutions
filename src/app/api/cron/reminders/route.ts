import { NextResponse } from 'next/server';
import { addDays, subDays } from 'date-fns';
import { prisma } from '@/lib/prisma';
import { createNotification } from '@/lib/notifications';

async function runReminders(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get('authorization');

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const now = new Date();
  let taskReminders = 0;
  let approvalReminders = 0;
  let invoiceReminders = 0;

  // 1. Overdue tasks
  const overdueTasks = await prisma.task.findMany({
    where: {
      dueDate: { lt: now },
      status: { not: 'DONE' },
      reminderSentAt: null,
    },
    include: {
      business: {
        select: {
          id: true,
          businessName: true,
          focalAssignment: { select: { focalPersonId: true } },
        },
      },
    },
    take: 50,
  });

  for (const task of overdueTasks) {
    const targetUserId = task.assignedToId ?? task.business.focalAssignment?.focalPersonId;
    if (targetUserId) {
      await createNotification({
        userId: targetUserId,
        businessId: task.businessId,
        title: `Overdue task: ${task.title}`,
        body: `Task for ${task.business.businessName} is past its due date.`,
        link: task.assignedToId ? '/team' : `/focal/businesses/${task.businessId}`,
        sendEmail: true,
      });
      taskReminders += 1;
    }
    await prisma.task.update({
      where: { id: task.id },
      data: { reminderSentAt: now },
    });
  }

  // 2. Pending approvals older than 3 days
  const threeDaysAgo = subDays(now, 3);
  const staleDeliverables = await prisma.deliverable.findMany({
    where: {
      approvalStatus: 'PENDING',
      createdAt: { lt: threeDaysAgo },
      reminderSentAt: null,
    },
    include: {
      business: { select: { id: true, ownerId: true, businessName: true } },
    },
    take: 50,
  });

  for (const deliv of staleDeliverables) {
    await createNotification({
      userId: deliv.business.ownerId,
      businessId: deliv.businessId,
      title: `Reminder: Approve deliverable "${deliv.title}"`,
      body: `This deliverable for ${deliv.business.businessName} has been waiting for your review for over 3 days.`,
      link: '/dashboard/deliverables',
      sendEmail: true,
    });
    await prisma.deliverable.update({
      where: { id: deliv.id },
      data: { reminderSentAt: now },
    });
    approvalReminders += 1;
  }

  // 3. Invoices due within 24 hours or overdue
  const dueSoonInvoices = await prisma.invoice.findMany({
    where: {
      status: { in: ['ISSUED', 'OVERDUE'] },
      dueDate: { lte: addDays(now, 1) },
      reminderSentAt: null,
    },
    include: {
      business: { select: { id: true, ownerId: true, businessName: true } },
    },
    take: 50,
  });

  for (const inv of dueSoonInvoices) {
    const isPastDue = inv.dueDate < now;
    await prisma.invoice.update({
      where: { id: inv.id },
      data: {
        status: isPastDue ? 'OVERDUE' : inv.status,
        reminderSentAt: now,
      },
    });
    await createNotification({
      userId: inv.business.ownerId,
      businessId: inv.businessId,
      title: `Invoice ${inv.invoiceNumber} ${isPastDue ? 'is overdue' : 'is due soon'}`,
      body: `${inv.title} (${inv.currency} ${inv.amount.toLocaleString()}) requires payment confirmation.`,
      link: '/dashboard/billing',
      sendEmail: true,
    });
    invoiceReminders += 1;
  }

  return NextResponse.json({
    ok: true,
    taskReminders,
    approvalReminders,
    invoiceReminders,
  });
}

export async function GET(request: Request) {
  return runReminders(request);
}

export async function POST(request: Request) {
  return runReminders(request);
}
