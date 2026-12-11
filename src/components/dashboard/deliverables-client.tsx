'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { ExternalLink, FileText, Film, Image as ImageIcon } from 'lucide-react';
import { decideDeliverableAction } from '@/actions/dashboard-actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';

export interface DeliverableDTO {
  id: string;
  title: string;
  description: string | null;
  type: 'IMAGE' | 'DOCUMENT' | 'VIDEO_LINK';
  url: string;
  fileName: string | null;
  maxRevisionRounds: number;
  currentRound: number;
  approvalStatus: string;
  createdAt: string;
  rounds: Array<{
    id: string;
    roundNumber: number;
    decision: string;
    comment: string | null;
    createdAt: string;
  }>;
}

export function DeliverablesClient({
  businessId,
  deliverables,
}: {
  businessId: string;
  deliverables: DeliverableDTO[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [comments, setComments] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleDecision = async (
    deliverableId: string,
    decision: 'APPROVED' | 'CHANGES_REQUESTED',
  ) => {
    setBusyId(deliverableId);
    try {
      const res = await decideDeliverableAction(businessId, {
        deliverableId,
        decision,
        comment: comments[deliverableId] ?? '',
      });
      if (!res.ok) {
        toast({ title: 'Action failed', description: res.error, tone: 'danger' });
        return;
      }
      toast({
        title: decision === 'APPROVED' ? 'Deliverable approved' : 'Revision requested',
        tone: 'success',
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-navy">Deliverables & Approvals</h1>
        <p className="mt-1 text-sm text-muted">
          Review designs, documents, and shared video links. Each deliverable includes up to 3 free
          revision rounds.
        </p>
      </div>

      {deliverables.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted">
            No deliverables uploaded yet. Once your team completes drafts for an active service,
            they will appear here for approval.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {deliverables.map((d) => {
            const Icon =
              d.type === 'IMAGE' ? ImageIcon : d.type === 'VIDEO_LINK' ? Film : FileText;
            return (
              <Card key={d.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-bronze" strokeWidth={1.5} />
                      <CardTitle>{d.title}</CardTitle>
                    </div>
                    <StatusBadge status={d.approvalStatus} />
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Revision Round {d.currentRound} of {d.maxRevisionRounds} &middot;{' '}
                    {format(new Date(d.createdAt), 'MMM d, yyyy')}
                  </p>
                </CardHeader>
                <CardContent className="space-y-4">
                  {d.description ? <p className="text-sm text-ink">{d.description}</p> : null}

                  {d.type === 'IMAGE' ? (
                    <div className="overflow-hidden rounded border border-mist bg-page">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={d.url}
                        alt={d.title}
                        className="max-h-64 w-full object-contain"
                      />
                    </div>
                  ) : null}

                  <a
                    href={d.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-bronze hover:underline"
                  >
                    <span>
                      {d.type === 'VIDEO_LINK'
                        ? 'Open shared video link'
                        : d.fileName || 'Open file'}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </a>

                  {d.approvalStatus !== 'APPROVED' ? (
                    <div className="space-y-2 border-t border-mist pt-3">
                      <Input
                        placeholder="Add approval note or requested changes..."
                        value={comments[d.id] ?? ''}
                        onChange={(e) =>
                          setComments((prev) => ({ ...prev, [d.id]: e.target.value }))
                        }
                      />
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={busyId === d.id}
                          onClick={() => handleDecision(d.id, 'APPROVED')}
                        >
                          Approve
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={busyId === d.id || d.currentRound >= d.maxRevisionRounds}
                          onClick={() => handleDecision(d.id, 'CHANGES_REQUESTED')}
                        >
                          Request Changes
                        </Button>
                      </div>
                    </div>
                  ) : null}

                  {d.rounds.length > 0 ? (
                    <div className="space-y-1.5 border-t border-mist pt-3">
                      <p className="text-xs font-semibold text-navy">Approval History</p>
                      {d.rounds.map((r) => (
                        <div key={r.id} className="text-xs text-muted">
                          Round {r.roundNumber}: <strong>{r.decision.replace('_', ' ')}</strong>
                          {r.comment ? ` — "${r.comment}"` : ''}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
