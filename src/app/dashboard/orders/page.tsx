import { startOfDay, subDays } from 'date-fns';
import { prisma } from '@/lib/prisma';
import { requireOwnerWorkspace } from '@/lib/owner-context';
import { OrdersClient } from '@/components/dashboard/orders-client';

export const dynamic = 'force-dynamic';

export default async function OrdersPage() {
  const { business } = await requireOwnerWorkspace();

  const orders = await prisma.orderRecord.findMany({
    where: { businessId: business.id },
    orderBy: { orderDate: 'desc' },
    take: 200,
  });

  const now = new Date();
  const todayStart = startOfDay(now);
  const weekStart = subDays(now, 7);

  const todayOrders = orders.filter((o) => o.orderDate >= todayStart);
  const weekOrders = orders.filter((o) => o.orderDate >= weekStart);

  return (
    <OrdersClient
      businessId={business.id}
      todayCount={todayOrders.length}
      todayTotal={todayOrders.reduce((s, o) => s + o.amount, 0)}
      weekCount={weekOrders.length}
      weekTotal={weekOrders.reduce((s, o) => s + o.amount, 0)}
      orders={orders.map((o) => ({
        id: o.id,
        orderRef: o.orderRef,
        customerFirstName: o.customerFirstName,
        city: o.city,
        itemsSummary: o.itemsSummary,
        amount: o.amount,
        isCod: o.isCod,
        courier: o.courier,
        trackingNumber: o.trackingNumber,
        status: o.status,
        orderDate: o.orderDate.toISOString(),
      }))}
    />
  );
}
