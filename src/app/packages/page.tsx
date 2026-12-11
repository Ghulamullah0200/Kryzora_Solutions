import Link from 'next/link';
import { getLocale } from 'next-intl/server';
import { CheckCircle2 } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { PublicShell } from '@/components/layout/public-shell';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function PackagesPage() {
  const locale = await getLocale();
  const isUr = locale === 'ur';

  let packages: Awaited<ReturnType<typeof prisma.package.findMany>> = [];
  try {
    packages = await prisma.package.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
    });
  } catch {
    packages = [];
  }

  return (
    <PublicShell>
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="max-w-2xl">
          <h1 className="font-serif text-3xl font-semibold text-navy">
            {isUr ? 'ماہانہ گروتھ پیکجز' : 'Monthly Growth Packages'}
          </h1>
          <p className="mt-2 text-sm text-muted sm:text-base">
            {isUr
              ? 'اپنے کاروبار کے مرحلے کے مطابق پیکج منتخب کریں۔ آپ جب چاہیں اپ گریڈ کر سکتے ہیں۔'
              : 'Structured monthly support managed by your dedicated Focal Person. Start lean or scale with full operations support.'}
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {packages.map((pkg) => (
            <Card
              key={pkg.id}
              className={pkg.highlighted ? 'border-bronze ring-1 ring-bronze/30' : ''}
            >
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>{isUr ? pkg.nameUr : pkg.nameEn}</CardTitle>
                  {pkg.highlighted ? (
                    <span className="rounded bg-bronze-soft px-2 py-0.5 text-xs font-medium text-bronze">
                      Recommended
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 font-serif text-2xl font-semibold text-navy">
                  {pkg.currency} {pkg.priceMonthly.toLocaleString()}
                  <span className="font-sans text-xs font-normal text-muted"> / month</span>
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted">
                  {isUr ? pkg.descriptionUr : pkg.descriptionEn}
                </p>
                <ul className="space-y-2 text-sm text-ink">
                  {(isUr ? pkg.featuresUr : pkg.featuresEn).map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-success"
                        strokeWidth={1.5}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/register" className="block pt-2">
                  <Button
                    variant={pkg.highlighted ? 'primary' : 'secondary'}
                    className="w-full"
                  >
                    {isUr ? 'اس پیکج سے آغاز کریں' : 'Get Started'}
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </PublicShell>
  );
}
