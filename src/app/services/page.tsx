import Link from 'next/link';
import { getLocale } from 'next-intl/server';
import { CheckCircle2, Clock } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { PublicShell } from '@/components/layout/public-shell';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function ServicesPage() {
  const locale = await getLocale();
  const isUr = locale === 'ur';

  let services: Awaited<ReturnType<typeof prisma.service.findMany>> = [];
  try {
    services = await prisma.service.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
    });
  } catch {
    services = [];
  }

  return (
    <PublicShell>
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="max-w-2xl">
          <h1 className="font-serif text-3xl font-semibold text-navy">
            {isUr ? 'کرائیزورا گروتھ سروسز' : 'Growth Services'}
          </h1>
          <p className="mt-2 text-sm text-muted sm:text-base">
            {isUr
              ? 'اپنی ضرورت کے مطابق سروس منتخب کریں اور اپنے فوکل پرسن سے شفاف کوٹ حاصل کریں۔'
              : 'Request any service inside your hub. Your Focal Person prepares a clear scope, timeline, and quote before work begins.'}
          </p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {services.map((svc) => (
            <Card key={svc.id}>
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <CardTitle>{isUr ? svc.nameUr : svc.nameEn}</CardTitle>
                  <span className="inline-flex items-center gap-1 rounded border border-mist bg-page px-2 py-0.5 text-xs font-medium text-navy">
                    <Clock className="h-3.5 w-3.5 text-bronze" strokeWidth={1.5} />
                    {svc.typicalTimeline}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted">
                  {isUr ? svc.descriptionUr : svc.descriptionEn}
                </p>
                <ul className="space-y-1.5 text-sm text-ink">
                  {(isUr ? svc.inclusionsUr : svc.inclusionsEn).map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-success"
                        strokeWidth={1.5}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-mist pt-3">
                  <span className="text-xs font-semibold text-navy">{svc.defaultPriceNote}</span>
                  <Link href="/register">
                    <Button variant="primary" size="sm">
                      {isUr ? 'درخواست کریں' : 'Request in Hub'}
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </PublicShell>
  );
}
