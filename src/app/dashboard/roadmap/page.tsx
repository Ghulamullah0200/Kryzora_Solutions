import Link from 'next/link';
import { format } from 'date-fns';
import { Compass } from 'lucide-react';
import type { RoadmapPhase } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireOwnerWorkspace } from '@/lib/owner-context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';

export const dynamic = 'force-dynamic';

const PHASES: Array<{ key: RoadmapPhase; title: string; subtitle: string }> = [
  { key: 'FOUNDATION', title: 'Phase 1: Foundation', subtitle: 'Storefront, pricing, content & courier setup' },
  { key: 'VISIBILITY', title: 'Phase 2: Visibility', subtitle: 'Consistent Instagram & WhatsApp presence' },
  { key: 'SALES', title: 'Phase 3: Sales', subtitle: 'Targeted Meta ads & inquiry conversion' },
  { key: 'SCALE', title: 'Phase 4: Scale', subtitle: 'Margin growth, retention & backup operations' },
];

export default async function RoadmapPage() {
  const { business } = await requireOwnerWorkspace();

  const milestones = await prisma.roadmapMilestone.findMany({
    where: { businessId: business.id },
    orderBy: [{ sortOrder: 'asc' }, { targetDate: 'asc' }],
    include: {
      service: { select: { id: true, nameEn: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-navy">Growth Roadmap</h1>
        <p className="mt-1 text-sm text-muted">
          Tailored step-by-step milestones for {business.businessName}. Your Focal Person updates
          progress as each step moves forward.
        </p>
      </div>

      {milestones.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No roadmap milestones yet"
          description="Your Focal Person can generate or customize milestones for your business."
          actionLabel="Message Focal Person"
          actionHref="/dashboard/messages"
        />
      ) : (
        <div className="space-y-5">
          {PHASES.map((phase) => {
            const items = milestones.filter((m) => m.phase === phase.key);
            if (items.length === 0) return null;

            return (
              <Card key={phase.key}>
                <CardHeader>
                  <CardTitle>{phase.title}</CardTitle>
                  <p className="text-xs text-muted">{phase.subtitle}</p>
                </CardHeader>
                <CardContent className="divide-y divide-mist p-0">
                  {items.map((m) => (
                    <div
                      key={m.id}
                      className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:px-6"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-medium text-navy">{m.title}</h3>
                          <StatusBadge status={m.status} />
                        </div>
                        {m.description ? (
                          <p className="text-sm text-muted">{m.description}</p>
                        ) : null}
                        {m.targetDate ? (
                          <p className="text-xs text-muted">
                            Target date: {format(m.targetDate, 'MMM d, yyyy')}
                          </p>
                        ) : null}
                      </div>

                      {m.service ? (
                        <Link
                          href={`/dashboard/services?request=${m.service.id}`}
                          className="shrink-0"
                        >
                          <Button variant="secondary" size="sm">
                            Request {m.service.nameEn}
                          </Button>
                        </Link>
                      ) : null}
                    </div>
                  ))}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
