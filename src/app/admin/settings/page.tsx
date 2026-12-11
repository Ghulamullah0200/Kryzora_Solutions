import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth-helpers';
import { AdminSettingsClient } from '@/components/admin/admin-settings-client';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  await requireUser(['ADMIN']);

  const setting = await prisma.siteSetting.findUnique({ where: { id: 'default' } });

  return (
    <AdminSettingsClient
      initial={{
        publicWhatsapp: setting?.publicWhatsapp ?? '',
        publicEmail: setting?.publicEmail ?? '',
        showPublicContact: setting?.showPublicContact ?? false,
        paymentInstructions:
          setting?.paymentInstructions ??
          'Transfer to the Kryzora business bank account or mobile wallet shared in your invoice, then click "I have paid".',
        defaultRevisionRounds: setting?.defaultRevisionRounds ?? 3,
      }}
    />
  );
}
