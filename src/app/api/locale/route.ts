import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const localeSchema = z.object({
  locale: z.enum(['en', 'ur']),
});

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = localeSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid locale' }, { status: 400 });
    }

    const locale = parsed.data.locale;
    const session = await auth();
    const userId = (session?.user as { id?: string } | undefined)?.id;
    if (userId) {
      await prisma.user.update({
        where: { id: userId },
        data: { language: locale === 'ur' ? 'UR' : 'EN' },
      });
    }

    const response = NextResponse.json({ locale });
    response.cookies.set('kryzora_locale', locale, {
      httpOnly: false,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
    });
    return response;
  } catch {
    return NextResponse.json({ error: 'Unable to update language' }, { status: 500 });
  }
}
