import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth-helpers';
import { TeamKanbanClient } from '@/components/team/team-kanban-client';

export const dynamic = 'force-dynamic';

export default async function TeamPage() {
  const user = await requireUser(['TEAM_MEMBER', 'ADMIN']);

  const tasks = await prisma.task.findMany({
    where:
      user.role === 'ADMIN'
        ? {}
        : {
            OR: [
              { assignedToId: user.id },
              ...(user.specialty ? [{ specialty: user.specialty, assignedToId: null }] : []),
            ],
          },
    orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
    include: {
      business: { select: { id: true, businessName: true } },
      comments: {
        orderBy: { createdAt: 'asc' },
        include: { author: { select: { name: true } } },
      },
    },
  });

  return (
    <TeamKanbanClient
      tasks={tasks.map((t) => ({
        id: t.id,
        businessId: t.business.id,
        businessName: t.business.businessName,
        serviceRequestId: t.serviceRequestId,
        title: t.title,
        description: t.description,
        specialty: t.specialty,
        status: t.status,
        dueDate: t.dueDate ? t.dueDate.toISOString() : null,
        comments: t.comments.map((c) => ({
          id: c.id,
          authorName: c.author.name,
          body: c.body,
          createdAt: c.createdAt.toISOString(),
        })),
      }))}
    />
  );
}
