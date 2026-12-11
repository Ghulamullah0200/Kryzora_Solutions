import { addDays } from 'date-fns';
import type { BusinessStage, MilestoneStatus, RoadmapPhase } from '@prisma/client';

export interface RoadmapGeneratorInput {
  stage: BusinessStage;
  salesChannels: string[];
  websiteUrl?: string | null;
  adBudgetRange?: string | null;
  challenges: string[];
  goals: string[];
  interestedServices: string[];
  startDate?: Date;
}

export interface GeneratedMilestone {
  title: string;
  description: string;
  phase: RoadmapPhase;
  targetDate: Date;
  status: MilestoneStatus;
  sortOrder: number;
  recommendedServiceSlug: string | null;
}

const CHALLENGE_RULES: Array<{
  match: (input: RoadmapGeneratorInput) => boolean;
  milestone: Omit<GeneratedMilestone, 'targetDate' | 'status' | 'sortOrder'>;
  offsetDays: number;
}> = [
  {
    match: (input) =>
      !input.websiteUrl?.trim() && !input.salesChannels.includes('website'),
    milestone: {
      title: 'Launch startup website',
      description:
        'Build a fast, mobile-first storefront with clear product categories, WhatsApp order integration, and trust details.',
      phase: 'FOUNDATION',
      recommendedServiceSlug: 'startup-website',
    },
    offsetDays: 14,
  },
  {
    match: (input) =>
      input.challenges.includes('poor_product_content') ||
      input.interestedServices.includes('brand-shoots'),
    milestone: {
      title: 'Brand shoot and product content pack',
      description:
        'Organize a clean product photography and short-form video shoot so every listing looks consistent and trustworthy.',
      phase: 'FOUNDATION',
      recommendedServiceSlug: 'brand-shoots',
    },
    offsetDays: 18,
  },
  {
    match: (input) =>
      input.challenges.includes('pricing_and_profit') ||
      input.interestedServices.includes('product-evaluation'),
    milestone: {
      title: 'Product evaluation and margin review',
      description:
        'Audit unit costs, packaging quality, and selling prices to ensure healthy margins before scaling ads.',
      phase: 'FOUNDATION',
      recommendedServiceSlug: 'product-evaluation',
    },
    offsetDays: 10,
  },
  {
    match: (input) =>
      input.challenges.includes('suppliers') ||
      input.interestedServices.includes('supplier-management'),
    milestone: {
      title: 'Supplier audit and backup supplier list',
      description:
        'Verify primary vendor lead times, negotiate rates, and secure at least one vetted backup supplier per key item.',
      phase: 'FOUNDATION',
      recommendedServiceSlug: 'supplier-management',
    },
    offsetDays: 21,
  },
  {
    match: (input) =>
      input.challenges.includes('delivery_problems') ||
      input.interestedServices.includes('delivery-and-logistics'),
    milestone: {
      title: 'Courier comparison and delivery SOP',
      description:
        'Standardize packaging, compare Cash-on-Delivery couriers, and set up daily dispatch tracking to cut returns.',
      phase: 'FOUNDATION',
      recommendedServiceSlug: 'delivery-and-logistics',
    },
    offsetDays: 24,
  },
  {
    match: (input) =>
      input.challenges.includes('no_time_or_organization') ||
      input.interestedServices.includes('instagram-management'),
    milestone: {
      title: 'Instagram page management handover',
      description:
        'Set up a weekly content calendar, bio optimization, highlights, and caption approval workflow.',
      phase: 'VISIBILITY',
      recommendedServiceSlug: 'instagram-management',
    },
    offsetDays: 28,
  },
  {
    match: (input) =>
      input.challenges.includes('not_enough_customers') ||
      input.interestedServices.includes('product-posts-and-videos'),
    milestone: {
      title: 'Weekly product posts and reels calendar',
      description:
        'Publish consistent product showcase reels, carousel posts, and WhatsApp status graphics built for mobile buyers.',
      phase: 'VISIBILITY',
      recommendedServiceSlug: 'product-posts-and-videos',
    },
    offsetDays: 35,
  },
  {
    match: (input) =>
      input.challenges.includes('ads') ||
      !input.adBudgetRange ||
      input.adBudgetRange === 'none' ||
      input.interestedServices.includes('meta-ad-campaigns'),
    milestone: {
      title: 'Set up Meta ad account and first campaign',
      description:
        'Configure Meta Business Manager, pixel/catalog basics, and launch a controlled WhatsApp/website lead campaign.',
      phase: 'SALES',
      recommendedServiceSlug: 'meta-ad-campaigns',
    },
    offsetDays: 42,
  },
];

export function generateGrowthRoadmap(input: RoadmapGeneratorInput): GeneratedMilestone[] {
  const baseDate = input.startDate ?? new Date();
  const milestones: GeneratedMilestone[] = [];
  const seenTitles = new Set<string>();

  const pushUnique = (
    item: Omit<GeneratedMilestone, 'targetDate' | 'status' | 'sortOrder'>,
    offsetDays: number,
  ) => {
    if (seenTitles.has(item.title)) return;
    seenTitles.add(item.title);
    milestones.push({
      ...item,
      targetDate: addDays(baseDate, offsetDays),
      status: 'NOT_STARTED',
      sortOrder: milestones.length + 1,
    });
  };

  // Always start with an initial discovery & catalog baseline for early-stage businesses
  if (input.stage === 'IDEA_ONLY' || input.stage === 'UNDER_6_MONTHS') {
    pushUnique(
      {
        title: 'Business profile & offer positioning review',
        description:
          'Finalize top 5 hero products, clear WhatsApp order flow, and pricing structure with your Focal Person.',
        phase: 'FOUNDATION',
        recommendedServiceSlug: 'product-evaluation',
      },
      7,
    );
  }

  for (const rule of CHALLENGE_RULES) {
    if (rule.match(input)) {
      pushUnique(rule.milestone, rule.offsetDays);
    }
  }

  // Ensure every roadmap includes at least one Scale milestone so the 4 phases feel complete
  if (!milestones.some((m) => m.phase === 'SALES')) {
    pushUnique(
      {
        title: 'Conversion & repeat-buyer campaign',
        description:
          'Turn WhatsApp and Instagram inquiries into repeat customers using broadcast offers and retargeting.',
        phase: 'SALES',
        recommendedServiceSlug: 'meta-ad-campaigns',
      },
      45,
    );
  }

  pushUnique(
    {
      title: 'Monthly performance review & scale plan',
      description:
        'Review cost per order, courier return rate, and top-margin SKUs to plan next month’s growth targets.',
      phase: 'SCALE',
      recommendedServiceSlug: null,
    },
    60,
  );

  // Sort by phase order, then targetDate
  const phaseOrder: Record<RoadmapPhase, number> = {
    FOUNDATION: 1,
    VISIBILITY: 2,
    SALES: 3,
    SCALE: 4,
  };

  return milestones
    .sort((a, b) => {
      const p = phaseOrder[a.phase] - phaseOrder[b.phase];
      if (p !== 0) return p;
      return a.targetDate.getTime() - b.targetDate.getTime();
    })
    .map((m, idx) => ({ ...m, sortOrder: idx + 1 }));
}
