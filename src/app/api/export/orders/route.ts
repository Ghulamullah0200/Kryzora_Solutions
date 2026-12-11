import { NextResponse } from 'next/server';
import Papa from 'papaparse';
import { prisma } from '@/lib/prisma';
import { requireBusinessContext } from '@/lib/auth-helpers';
import { AuthorizationError } from '@/lib/permissions';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get('businessId');
    if (!businessId) {
      return NextResponse.json({ error: 'businessId is required' }, { status: 400 });
    }

    await requireBusinessContext(businessId, { allowRestricted: true });

    const orders = await prisma.orderRecord.findMany({
      where: { businessId },
      orderBy: { orderDate: 'desc' },
      take: 1000,
    });

    const csv = Papa.unparse(
      orders.map((o) => ({
        OrderRef: o.orderRef,
        CustomerFirstName: o.customerFirstName,
        City: o.city,
        Items: o.itemsSummary,
        AmountPKR: o.amount,
        COD: o.isCod ? 'Yes' : 'No',
        Courier: o.courier ?? '',
        TrackingNumber: o.trackingNumber ?? '',
        Status: o.status,
        OrderDate: o.orderDate.toISOString().slice(0, 10),
      })),
    );

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="kryzora-orders-${businessId.slice(-6)}.csv"`,
      },
    });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    return NextResponse.json({ error: 'Failed to export orders' }, { status: 500 });
  }
}
