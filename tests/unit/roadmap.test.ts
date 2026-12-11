import { describe, expect, it } from 'vitest';
import { generateGrowthRoadmap } from '@/lib/roadmap';

describe('generateGrowthRoadmap', () => {
  it('maps onboarding challenges and missing website into expected milestones', () => {
    const roadmap = generateGrowthRoadmap({
      stage: 'UNDER_6_MONTHS',
      salesChannels: ['instagram', 'whatsapp'],
      websiteUrl: '',
      adBudgetRange: 'none',
      challenges: [
        'poor_product_content',
        'delivery_problems',
        'suppliers',
        'ads',
        'no_time_or_organization',
      ],
      goals: ['increase_monthly_orders'],
      interestedServices: [],
      startDate: new Date('2026-01-01T00:00:00Z'),
    });

    const titles = roadmap.map((m) => m.title);
    expect(titles).toContain('Launch startup website');
    expect(titles).toContain('Brand shoot and product content pack');
    expect(titles).toContain('Courier comparison and delivery SOP');
    expect(titles).toContain('Supplier audit and backup supplier list');
    expect(titles).toContain('Instagram page management handover');
    expect(titles).toContain('Set up Meta ad account and first campaign');
    expect(titles).toContain('Monthly performance review & scale plan');

    // Phases must be ordered FOUNDATION -> VISIBILITY -> SALES -> SCALE
    const phaseRank: Record<string, number> = {
      FOUNDATION: 1,
      VISIBILITY: 2,
      SALES: 3,
      SCALE: 4,
    };
    for (let i = 1; i < roadmap.length; i++) {
      expect(phaseRank[roadmap[i]!.phase]!).toBeGreaterThanOrEqual(
        phaseRank[roadmap[i - 1]!.phase]!,
      );
    }
  });

  it('skips startup website milestone when website is already present', () => {
    const roadmap = generateGrowthRoadmap({
      stage: 'OVER_2_YEARS',
      salesChannels: ['website', 'instagram'],
      websiteUrl: 'https://mybrand.example',
      adBudgetRange: 'PKR 30,000 - 75,000',
      challenges: ['not_enough_customers'],
      goals: ['increase_monthly_orders'],
      interestedServices: [],
    });

    expect(roadmap.some((m) => m.title === 'Launch startup website')).toBe(false);
    expect(roadmap.some((m) => m.recommendedServiceSlug === 'product-posts-and-videos')).toBe(true);
  });
});
