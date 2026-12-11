import { prisma } from '@/lib/prisma';
import { requireOwnerWorkspace } from '@/lib/owner-context';
import { ContentClient } from '@/components/dashboard/content-client';

export const dynamic = 'force-dynamic';

export default async function ContentPage() {
  const { business } = await requireOwnerWorkspace();

  const posts = await prisma.contentPost.findMany({
    where: { businessId: business.id },
    orderBy: { scheduledDate: 'asc' },
  });

  return (
    <ContentClient
      businessId={business.id}
      posts={posts.map((p) => ({
        id: p.id,
        scheduledDate: p.scheduledDate.toISOString(),
        platform: p.platform,
        title: p.title,
        caption: p.caption,
        mediaUrl: p.mediaUrl,
        status: p.status,
        ownerApproved: p.ownerApproved,
        ownerComment: p.ownerComment,
      }))}
    />
  );
}
