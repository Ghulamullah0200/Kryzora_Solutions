import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth-helpers';
import { BrandLogo } from '@/components/ui/logo';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import {
  OnboardingWizard,
  type OnboardingInitialData,
} from '@/components/onboarding/onboarding-wizard';

export const dynamic = 'force-dynamic';

export default async function OnboardingPage() {
  const user = await requireUser(['BUSINESS_OWNER', 'ADMIN']);

  const [profile, services] = await Promise.all([
    prisma.businessProfile.findUnique({ where: { ownerId: user.id } }),
    prisma.service.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
      select: { slug: true, nameEn: true },
    }),
  ]);

  if (profile?.onboardingCompleted) {
    redirect('/dashboard');
  }

  const initial: OnboardingInitialData = {
    onboardingStep: profile?.onboardingStep ?? 1,
    businessName: profile?.businessName ?? '',
    category: profile?.category ?? 'FASHION',
    city: profile?.city ?? '',
    stage: profile?.stage ?? 'UNDER_6_MONTHS',
    salesChannels: profile?.salesChannels ?? ['instagram'],
    instagramHandle: profile?.instagramHandle ?? '',
    whatsappInfo: profile?.whatsappInfo ?? '',
    facebookHandle: profile?.facebookHandle ?? '',
    websiteUrl: profile?.websiteUrl ?? '',
    productsCount: profile?.productsCount !== null && profile?.productsCount !== undefined ? String(profile.productsCount) : '',
    monthlyOrders: profile?.monthlyOrders !== null && profile?.monthlyOrders !== undefined ? String(profile.monthlyOrders) : '',
    adBudgetRange: profile?.adBudgetRange ?? 'none',
    challenges: profile?.challenges ?? [],
    goals: profile?.goals ?? [],
    interestedServices: profile?.interestedServices ?? [],
    language: user.language,
    preferredContactTime: profile?.preferredContactTime ?? '2:00 PM - 5:00 PM',
    ownerGender: profile?.ownerGender ?? '',
  };

  return (
    <div className="min-h-screen bg-page px-4 py-6 sm:px-6">
      <header className="mx-auto mb-8 flex max-w-2xl items-center justify-between">
        <BrandLogo />
        <LanguageSwitcher />
      </header>
      <OnboardingWizard initial={initial} services={services} />
    </div>
  );
}
