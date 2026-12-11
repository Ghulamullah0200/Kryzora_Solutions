import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const servicesCount = await prisma.service.count();
    return NextResponse.json({
      status: 'ok',
      database: 'connected',
      authConfigured: Boolean(process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET),
      servicesCount,
    });
  } catch {
    return NextResponse.json(
      {
        status: 'degraded',
        database: 'disconnected',
        authConfigured: Boolean(process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET),
      },
      { status: 200 },
    );
  }
}
