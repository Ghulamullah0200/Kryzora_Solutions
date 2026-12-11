import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Package,
  Smartphone,
  Sparkles,
  Store,
} from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { PublicShell } from '@/components/layout/public-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const dynamic = 'force-dynamic';

async function getPublicCatalogPreview() {
  try {
    const [services, packages] = await Promise.all([
      prisma.service.findMany({
        where: { active: true },
        orderBy: { sortOrder: 'asc' },
        take: 4,
      }),
      prisma.package.findMany({
        where: { active: true },
        orderBy: { sortOrder: 'asc' },
        take: 3,
      }),
    ]);
    return { services, packages };
  } catch {
    return { services: [], packages: [] };
  }
}

export default async function HomePage() {
  const t = await getTranslations('home');
  const locale = await getLocale();
  const isUr = locale === 'ur';
  const { services, packages } = await getPublicCatalogPreview();

  const steps = [
    { title: t('step1Title'), desc: t('step1Desc'), icon: Store },
    { title: t('step2Title'), desc: t('step2Desc'), icon: Compass },
    { title: t('step3Title'), desc: t('step3Desc'), icon: ClipboardCheck },
    { title: t('step4Title'), desc: t('step4Desc'), icon: Package },
  ];

  return (
    <PublicShell>
      {/* Hero */}
      <section className="border-b border-mist bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded border border-mist bg-page px-3 py-1 text-xs font-medium text-navy">
              <Sparkles className="h-3.5 w-3.5 text-bronze" strokeWidth={1.5} />
              <span>{t('eyebrow')}</span>
            </p>
            <h1 className="mt-4 font-serif text-3xl font-semibold leading-tight text-navy sm:text-4xl">
              {t('heroTitle')}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">
              {t('heroSubtitle')}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/register">
                <Button variant="primary" size="lg">
                  <span>{t('primaryCta')}</span>
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" strokeWidth={1.5} />
                </Button>
              </Link>
              <Link href="/services">
                <Button variant="secondary" size="lg">
                  {t('secondaryCta')}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* How it works in 4 steps */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h2 className="font-serif text-2xl font-semibold text-navy">{t('howItWorksTitle')}</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <Card key={step.title}>
                <CardContent className="space-y-3 p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded border border-mist bg-page text-navy">
                    <Icon className="h-5 w-5" strokeWidth={1.5} />
                  </div>
                  <h3 className="font-serif text-base font-semibold text-navy">{step.title}</h3>
                  <p className="text-sm leading-relaxed text-muted">{step.desc}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Built for phone-first founders */}
      <section className="border-y border-mist bg-surface">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-12 sm:px-6 md:grid-cols-3 md:items-center">
          <div className="md:col-span-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-bronze">
              <Smartphone className="h-4 w-4" strokeWidth={1.5} />
              <span>Mobile-First Operations</span>
            </div>
            <h2 className="mt-2 font-serif text-2xl font-semibold text-navy">{t('phoneTitle')}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">{t('phoneBody')}</p>
          </div>
          <Card className="bg-page">
            <CardContent className="space-y-2.5 p-5 text-sm text-ink">
              <p className="font-serif font-semibold text-navy">Included for every business</p>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" strokeWidth={1.5} />
                <span>One dedicated Focal Person accountable for all tasks</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" strokeWidth={1.5} />
                <span>In-app messages & scheduled callback requests</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" strokeWidth={1.5} />
                <span>Clear quotes, deliverables & revision tracking</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Services Overview */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-2xl font-semibold text-navy">{t('servicesTitle')}</h2>
          <Link href="/services" className="text-sm font-medium text-bronze hover:underline">
            {t('viewAllServices')}
          </Link>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {services.length > 0 ? (
            services.map((svc) => (
              <Card key={svc.id}>
                <CardHeader>
                  <CardTitle>{isUr ? svc.nameUr : svc.nameEn}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted">
                    {isUr ? svc.descriptionUr : svc.descriptionEn}
                  </p>
                  <p className="text-xs font-medium text-navy">{svc.typicalTimeline}</p>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card className="sm:col-span-2 lg:col-span-4">
              <CardContent className="py-8 text-center text-sm text-muted">
                Browse our full 8-service growth catalog including Startup Websites, Brand Shoots,
                Meta Ad Campaigns, Instagram Management, Suppliers, and Delivery SOPs.
              </CardContent>
            </Card>
          )}
        </div>
      </section>

      {/* Packages Preview */}
      <section className="border-t border-mist bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-2xl font-semibold text-navy">{t('packagesTitle')}</h2>
            <Link href="/packages" className="text-sm font-medium text-bronze hover:underline">
              {t('viewAllPackages')}
            </Link>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {packages.length > 0 ? (
              packages.map((pkg) => (
                <Card
                  key={pkg.id}
                  className={pkg.highlighted ? 'border-bronze ring-1 ring-bronze/30' : ''}
                >
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle>{isUr ? pkg.nameUr : pkg.nameEn}</CardTitle>
                      {pkg.highlighted ? (
                        <span className="rounded bg-bronze-soft px-2 py-0.5 text-xs font-medium text-bronze">
                          Popular
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-2 font-serif text-xl font-semibold text-navy">
                      {pkg.currency} {pkg.priceMonthly.toLocaleString()}
                      <span className="font-sans text-xs font-normal text-muted"> / month</span>
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-muted">
                      {isUr ? pkg.descriptionUr : pkg.descriptionEn}
                    </p>
                    <ul className="space-y-2 text-sm text-ink">
                      {(isUr ? pkg.featuresUr : pkg.featuresEn).slice(0, 4).map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-success"
                            strokeWidth={1.5}
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                    <Link href="/register" className="block pt-1">
                      <Button
                        variant={pkg.highlighted ? 'primary' : 'secondary'}
                        className="w-full"
                      >
                        {t('primaryCta')}
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card className="md:col-span-3">
                <CardContent className="py-8 text-center text-sm text-muted">
                  Starter, Growth, and Scale monthly packages tailored for small and home-based
                  brands.{' '}
                  <Link href="/packages" className="font-medium text-bronze hover:underline">
                    View packages
                  </Link>
                  .
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
