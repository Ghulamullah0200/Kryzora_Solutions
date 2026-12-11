import { prisma } from '@/lib/prisma';
import { requireOwnerWorkspace } from '@/lib/owner-context';
import { BillingClient } from '@/components/dashboard/billing-client';

export const dynamic = 'force-dynamic';

export default async function BillingPage() {
  const { business } = await requireOwnerWorkspace();

  const [invoices, setting] = await Promise.all([
    prisma.invoice.findMany({
      where: { businessId: business.id },
      orderBy: { dueDate: 'desc' },
      include: { paymentClaims: { orderBy: { createdAt: 'desc' } } },
    }),
    prisma.siteSetting.findUnique({ where: { id: 'default' } }),
  ]);

  return (
    <BillingClient
      businessId={business.id}
      packageName={business.package?.nameEn ?? null}
      packagePrice={business.package?.priceMonthly ?? null}
      paymentInstructions={
        setting?.paymentInstructions ??
        'Transfer to your official Kryzora Solutions invoice account and submit your payment reference.'
      }
      invoices={invoices.map((i) => ({
        id: i.id,
        invoiceNumber: i.invoiceNumber,
        title: i.title,
        amount: i.amount,
        currency: i.currency,
        dueDate: i.dueDate.toISOString(),
        status: i.status,
        claims: i.paymentClaims.map((c) => ({
          id: c.id,
          amount: c.amount,
          referenceNote: c.referenceNote,
          status: c.status,
          createdAt: c.createdAt.toISOString(),
        })),
      }))}
    />
  );
}
