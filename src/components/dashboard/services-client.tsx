'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { CheckCircle2, Clock } from 'lucide-react';
import {
  createServiceRequestAction,
  respondToQuoteAction,
} from '@/actions/dashboard-actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/toast';

export interface ServiceItem {
  id: string;
  slug: string;
  nameEn: string;
  descriptionEn: string;
  inclusionsEn: string[];
  typicalTimeline: string;
  defaultPriceNote: string;
}

export interface RequestItem {
  id: string;
  serviceId: string;
  serviceName: string;
  goal: string;
  notes: string | null;
  stage: string;
  createdAt: string;
  quotes: Array<{
    id: string;
    scope: string;
    priceAmount: number;
    currency: string;
    timeline: string;
    status: string;
    ownerComment: string | null;
  }>;
}

const STAGES = ['REQUESTED', 'QUOTED', 'APPROVED', 'IN_PROGRESS', 'IN_REVIEW', 'DELIVERED', 'CLOSED'];

export function ServicesClient({
  businessId,
  services,
  requests,
  initialServiceId,
}: {
  businessId: string;
  services: ServiceItem[];
  requests: RequestItem[];
  initialServiceId?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [requestService, setRequestService] = useState<ServiceItem | null>(
    services.find((s) => s.id === initialServiceId) ?? null,
  );
  const [goal, setGoal] = useState('');
  const [notes, setNotes] = useState('');
  const [referenceLinks, setReferenceLinks] = useState('');
  const [preferredStartDate, setPreferredStartDate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [quoteComment, setQuoteComment] = useState<Record<string, string>>({});
  const [busyQuoteId, setBusyQuoteId] = useState<string | null>(null);

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestService) return;
    setSubmitting(true);
    try {
      const res = await createServiceRequestAction(businessId, {
        serviceId: requestService.id,
        goal,
        notes,
        referenceLinks,
        preferredStartDate,
      });
      if (!res.ok) {
        toast({ title: 'Could not submit request', description: res.error, tone: 'danger' });
        return;
      }
      toast({
        title: 'Service requested',
        description: 'Your Focal Person has been notified and will prepare a quote.',
        tone: 'success',
      });
      setRequestService(null);
      setGoal('');
      setNotes('');
      setReferenceLinks('');
      setPreferredStartDate('');
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuoteDecision = async (quoteId: string, decision: 'ACCEPTED' | 'DECLINED') => {
    setBusyQuoteId(quoteId);
    try {
      const res = await respondToQuoteAction(businessId, {
        quoteId,
        decision,
        comment: quoteComment[quoteId] ?? '',
      });
      if (!res.ok) {
        toast({ title: 'Quote action failed', description: res.error, tone: 'danger' });
        return;
      }
      toast({
        title: decision === 'ACCEPTED' ? 'Quote accepted' : 'Quote declined',
        tone: 'success',
      });
      router.refresh();
    } finally {
      setBusyQuoteId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-navy">Services & Requests</h1>
        <p className="mt-1 text-sm text-muted">
          Browse Kryzora services, request new work, and track quotes from request to delivery.
        </p>
      </div>

      <Tabs defaultValue={requests.length > 0 && !initialServiceId ? 'requests' : 'catalog'}>
        <TabsList>
          <TabsTrigger value="requests">My Requests ({requests.length})</TabsTrigger>
          <TabsTrigger value="catalog">Service Catalog ({services.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="requests" className="space-y-4">
          {requests.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-sm text-muted">
                You have not requested any services yet. Switch to Service Catalog to submit your
                first request.
              </CardContent>
            </Card>
          ) : (
            requests.map((req) => (
              <Card key={req.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle>{req.serviceName}</CardTitle>
                      <p className="mt-0.5 text-xs text-muted">
                        Requested {format(new Date(req.createdAt), 'MMM d, yyyy')}
                      </p>
                    </div>
                    <StatusBadge status={req.stage} />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-ink">{req.goal}</p>
                  {req.notes ? <p className="text-xs text-muted">Notes: {req.notes}</p> : null}

                  {/* Stage Tracker */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {STAGES.map((st, idx) => {
                      const currentIdx = STAGES.indexOf(req.stage);
                      const reached = req.stage !== 'CANCELLED' && idx <= currentIdx;
                      return (
                        <span
                          key={st}
                          className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                            reached
                              ? 'bg-navy text-white'
                              : 'border border-mist bg-page text-muted'
                          }`}
                        >
                          {st.replace('_', ' ')}
                        </span>
                      );
                    })}
                  </div>

                  {/* Quotes */}
                  {req.quotes.map((q) => (
                    <div
                      key={q.id}
                      className="space-y-3 rounded border border-mist bg-page p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-serif text-base font-semibold text-navy">
                          Quote: {q.currency} {q.priceAmount.toLocaleString()} &middot; {q.timeline}
                        </p>
                        <StatusBadge status={q.status} />
                      </div>
                      <p className="text-sm text-ink">{q.scope}</p>
                      {q.status === 'PENDING' ? (
                        <div className="space-y-2 pt-1">
                          <Input
                            placeholder="Optional comment for your Focal Person..."
                            value={quoteComment[q.id] ?? ''}
                            onChange={(e) =>
                              setQuoteComment((prev) => ({ ...prev, [q.id]: e.target.value }))
                            }
                          />
                          <div className="flex flex-wrap gap-2">
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={busyQuoteId === q.id}
                              onClick={() => handleQuoteDecision(q.id, 'ACCEPTED')}
                            >
                              Accept Quote
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={busyQuoteId === q.id}
                              onClick={() => handleQuoteDecision(q.id, 'DECLINED')}
                            >
                              Decline Quote
                            </Button>
                          </div>
                        </div>
                      ) : q.ownerComment ? (
                        <p className="text-xs text-muted">Your comment: {q.ownerComment}</p>
                      ) : null}
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="catalog">
          <div className="grid gap-4 md:grid-cols-2">
            {services.map((svc) => (
              <Card key={svc.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle>{svc.nameEn}</CardTitle>
                    <span className="inline-flex items-center gap-1 rounded border border-mist bg-page px-2 py-0.5 text-xs text-navy">
                      <Clock className="h-3.5 w-3.5 text-bronze" strokeWidth={1.5} />
                      {svc.typicalTimeline}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted">{svc.descriptionEn}</p>
                  <ul className="space-y-1 text-sm text-ink">
                    {svc.inclusionsEn.map((inc) => (
                      <li key={inc} className="flex items-start gap-2">
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-success"
                          strokeWidth={1.5}
                        />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex items-center justify-between border-t border-mist pt-3">
                    <span className="text-xs font-semibold text-navy">{svc.defaultPriceNote}</span>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setRequestService(svc)}
                    >
                      Request this service
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={Boolean(requestService)} onOpenChange={(o) => !o && setRequestService(null)}>
        <DialogContent
          title={requestService ? `Request: ${requestService.nameEn}` : 'Request Service'}
          description="Share your goal and preferred timing. Your Focal Person will send a detailed quote."
        >
          <form onSubmit={handleRequestSubmit} className="space-y-4">
            <Field label="What is your goal for this service?" htmlFor="goal">
              <Textarea
                id="goal"
                required
                placeholder="e.g. Launch a clean 20-product site connected to WhatsApp orders"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
              />
            </Field>
            <Field label="Notes or requirements (optional)" htmlFor="notes">
              <Textarea
                id="notes"
                placeholder="Colors, target products, or specific constraints"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Field>
            <Field label="Reference links (optional, comma separated)" htmlFor="referenceLinks">
              <Input
                id="referenceLinks"
                placeholder="https://instagram.com/..."
                value={referenceLinks}
                onChange={(e) => setReferenceLinks(e.target.value)}
              />
            </Field>
            <Field label="Preferred start date (optional)" htmlFor="preferredStartDate">
              <Input
                id="preferredStartDate"
                type="date"
                value={preferredStartDate}
                onChange={(e) => setPreferredStartDate(e.target.value)}
              />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setRequestService(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Request'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
