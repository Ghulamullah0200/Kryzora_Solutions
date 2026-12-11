import { prisma } from '@/lib/prisma';
import { requireOwnerWorkspace } from '@/lib/owner-context';
import { SettingsClient } from '@/components/dashboard/settings-client';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const { user, business } = await requireOwnerWorkspace();

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { emailNotifications: true },
  });

  return (
    <SettingsClient
      businessId={business.id}
      initial={{
        businessName: business.businessName,
        city: business.city,
        instagramHandle: business.instagramHandle ?? '',
        whatsappInfo: business.whatsappInfo ?? '',
        websiteUrl: business.websiteUrl ?? '',
        preferredContactTime: business.preferredContactTime ?? '',
        emailNotifications: dbUser?.emailNotifications ?? true,
      }}
    />
  );
}
