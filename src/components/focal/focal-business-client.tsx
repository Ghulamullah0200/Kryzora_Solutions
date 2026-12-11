'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import useSWR from 'swr';
import { format } from 'date-fns';
import type { MilestoneStatus, RoadmapPhase, ServiceRequestStage, TeamSpecialty } from '@prisma/client';
import { messagingTransport } from '@/lib/messaging/transport';
import {
  addAdMetricEntryAction,
  addRoadmapMilestoneAction,
  confirmPaymentClaimAction,
  createAdCampaignAction,
  createContentPostAction,
  createDeliverableAction,
  createInvoiceAction,
  createQuoteAction,
  createTaskAction,
  deleteMilestoneAction,
  postWeeklySummaryAction,
  updateMilestoneStatusAction,
  updateRequestStageAction,
} from '@/actions/staff-actions';
import {
  createOrderRecordAction,
  upsertProductAction,
  upsertSupplierAction,
} from '@/actions/dashboard-actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FileUploadField } from '@/components/ui/file-upload-field';
import { useToast } from '@/components/ui/toast';

export interface FocalWorkspaceProps {
  business: {
    id: string;
    businessName: string;
    city: string;
    category: string;
    ownerName: string;
  };
  currentUserId: string;
  defaultTab?: string;
  teamMembers: Array<{ id: string; name: string; specialty: TeamSpecialty | null }>;
  services: Array<{ id: string; nameEn: string }>;
  requests: Array<{
    id: string;
    serviceName: string;
    goal: string;
    stage: ServiceRequestStage;
    quotesCount: number;
  }>;
  milestones: Array<{
    id: string;
    title: string;
    phase: RoadmapPhase;
    status: MilestoneStatus;
    targetDate: string | null;
  }>;
  tasks: Array<{
    id: string;
    title: string;
    specialty: TeamSpecialty;
    status: string;
    assigneeName: string | null;
  }>;
  campaigns: Array<{ id: string; name: string; status: string; budget: number }>;
  products: Array<{ id: string; name: string; price: number; cost: number; photoStatus: string; evaluationNotes: string | null }>;
  suppliers: Array<{ id: string; name: string; item: string; price: number; status: string }>;
  orders: Array<{ id: string; orderRef: string; customerFirstName: string; amount: number; status: string }>;
  invoices: Array<{
    id: string;
    invoiceNumber: string;
    title: string;
    amount: number;
    status: string;
    claims: Array<{ id: string; amount: number; referenceNote: string | null; status: string }>;
  }>;
}

export function FocalBusinessClient({
  business,
  currentUserId,
  defaultTab = 'requests',
  teamMembers,
  services,
  requests,
  milestones,
  tasks,
  campaigns,
  products,
  suppliers,
  orders,
  invoices,
}: FocalWorkspaceProps) {
  const router = useRouter();
  const { toast } = useToast();

  // Quote state
  const [quoteReqId, setQuoteReqId] = useState(requests[0]?.id ?? '');
  const [quoteScope, setQuoteScope] = useState('');
  const [quotePrice, setQuotePrice] = useState('');
  const [quoteTimeline, setQuoteTimeline] = useState('7 business days');

  // Roadmap state
  const [msTitle, setMsTitle] = useState('');
  const [msDesc, setMsDesc] = useState('');
  const [msPhase, setMsPhase] = useState<RoadmapPhase>('FOUNDATION');
  const [msServiceId, setMsServiceId] = useState('');

  // Task & Deliverable state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSpec, setTaskSpec] = useState<TeamSpecialty>('DESIGNER');
  const [taskAssignee, setTaskAssignee] = useState(teamMembers[0]?.id ?? '');
  const [delivTitle, setDelivTitle] = useState('');
  const [delivType, setDelivType] = useState<'IMAGE' | 'DOCUMENT' | 'VIDEO_LINK'>('IMAGE');
  const [delivUrl, setDelivUrl] = useState('');
  const [delivReqId, setDelivReqId] = useState('');

  // Content, Ads, Product Eval
  const [postTitle, setPostTitle] = useState('');
  const [postCaption, setPostCaption] = useState('');
  const [postDate, setPostDate] = useState(new Date().toISOString().slice(0, 10));
  const [campName, setCampName] = useState('');
  const [campObj, setCampObj] = useState('WhatsApp Messages');
  const [campBudget, setCampBudget] = useState('15000');
  const [metricCampId, setMetricCampId] = useState(campaigns[0]?.id ?? '');
  const [metricSpend, setMetricSpend] = useState('');
  const [metricReach, setMetricReach] = useState('');
  const [metricClicks, setMetricClicks] = useState('');
  const [metricMsgs, setMetricMsgs] = useState('');
  const [metricOrders, setMetricOrders] = useState('');

  // Product eval, Supplier, Order, Invoice
  const [evalProdId, setEvalProdId] = useState(products[0]?.id ?? '');
  const [evalNotes, setEvalNotes] = useState('');
  const [supName, setSupName] = useState('');
  const [supItem, setSupItem] = useState('');
  const [supPrice, setSupPrice] = useState('');
  const [ordRef, setOrdRef] = useState('');
  const [ordCust, setOrdCust] = useState('');
  const [ordCity, setOrdCity] = useState('');
  const [ordItems, setOrdItems] = useState('');
  const [ordAmt, setOrdAmt] = useState('');
  const [invTitle, setInvTitle] = useState('');
  const [invAmt, setInvAmt] = useState('');
  const [invDue, setInvDue] = useState(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));

  // Weekly update + Messages
  const [weeklySummary, setWeeklySummary] = useState('');
  const [weeklyHighlights, setWeeklyHighlights] = useState('');
  const [msgBody, setMsgBody] = useState('');

  const { data: messages = [], mutate: mutateMessages } = useSWR(
    ['messages', business.id],
    () => messagingTransport.fetchMessages(business.id),
    { refreshInterval: messagingTransport.pollIntervalMs },
  );

  const notify = (ok: boolean, msg: string, err?: string) => {
    toast({
      title: ok ? msg : 'Action failed',
      description: ok ? undefined : err,
      tone: ok ? 'success' : 'danger',
    });
    if (ok) router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="rounded border border-bronze/40 bg-bronze-soft p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-bronze">
          Manage on behalf mode (all edits are audit-logged)
        </p>
        <h1 className="mt-1 font-serif text-2xl font-semibold text-navy">{business.businessName}</h1>
        <p className="text-sm text-muted">
          Owner: {business.ownerName} &middot; {business.city} &middot; {business.category}
        </p>
      </div>

      <Tabs defaultValue={defaultTab}>
        <TabsList>
          <TabsTrigger value="requests">Requests & Quotes</TabsTrigger>
          <TabsTrigger value="roadmap">Roadmap</TabsTrigger>
          <TabsTrigger value="tasks">Tasks & Deliverables</TabsTrigger>
          <TabsTrigger value="growth">Content, Ads & Products</TabsTrigger>
          <TabsTrigger value="ops">Suppliers, Orders & Billing</TabsTrigger>
          <TabsTrigger value="messages">Messages & Weekly Summary</TabsTrigger>
        </TabsList>

        {/* REQUESTS & QUOTES */}
        <TabsContent value="requests" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Service Requests</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-mist p-0">
              {requests.length === 0 ? (
                <p className="p-5 text-sm text-muted">No service requests yet.</p>
              ) : (
                requests.map((r) => (
                  <div key={r.id} className="space-y-2 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-navy">{r.serviceName}</p>
                      <StatusBadge status={r.stage} />
                    </div>
                    <p className="text-xs text-muted">{r.goal}</p>
                    <div className="flex items-center gap-2">
                      <Select
                        value={r.stage}
                        onChange={async (e) => {
                          const res = await updateRequestStageAction(
                            business.id,
                            r.id,
                            e.target.value as ServiceRequestStage,
                          );
                          notify(res.ok, 'Stage updated', res.error);
                        }}
                        className="min-h-[36px] py-1 text-xs"
                      >
                        <option value="REQUESTED">Requested</option>
                        <option value="QUOTED">Quoted</option>
                        <option value="APPROVED">Approved</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="IN_REVIEW">In Review</option>
                        <option value="DELIVERED">Delivered</option>
                        <option value="CLOSED">Closed</option>
                        <option value="CANCELLED">Cancelled</option>
                      </Select>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Send Quote</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await createQuoteAction(business.id, {
                    serviceRequestId: quoteReqId,
                    scope: quoteScope,
                    priceAmount: Number(quotePrice),
                    timeline: quoteTimeline,
                  });
                  if (res.ok) {
                    setQuoteScope('');
                    setQuotePrice('');
                  }
                  notify(res.ok, 'Quote sent to owner', res.error);
                }}
                className="space-y-3"
              >
                <Field label="Service Request" htmlFor="qReq">
                  <Select
                    id="qReq"
                    value={quoteReqId}
                    onChange={(e) => setQuoteReqId(e.target.value)}
                  >
                    {requests.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.serviceName} ({r.stage})
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Scope of Work" htmlFor="qScope">
                  <Textarea
                    id="qScope"
                    required
                    value={quoteScope}
                    onChange={(e) => setQuoteScope(e.target.value)}
                  />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Price (PKR)" htmlFor="qPrice">
                    <Input
                      id="qPrice"
                      type="number"
                      required
                      value={quotePrice}
                      onChange={(e) => setQuotePrice(e.target.value)}
                    />
                  </Field>
                  <Field label="Timeline" htmlFor="qTime">
                    <Input
                      id="qTime"
                      required
                      value={quoteTimeline}
                      onChange={(e) => setQuoteTimeline(e.target.value)}
                    />
                  </Field>
                </div>
                <Button type="submit" variant="primary" disabled={!quoteReqId}>
                  Send Quote
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ROADMAP */}
        <TabsContent value="roadmap" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Milestones ({milestones.length})</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-mist p-0">
              {milestones.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-2 p-4">
                  <div>
                    <p className="font-medium text-navy">{m.title}</p>
                    <p className="text-xs text-muted">{m.phase}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Select
                      value={m.status}
                      onChange={async (e) => {
                        const res = await updateMilestoneStatusAction(
                          business.id,
                          m.id,
                          e.target.value as MilestoneStatus,
                        );
                        notify(res.ok, 'Milestone updated', res.error);
                      }}
                      className="min-h-[36px] py-1 text-xs"
                    >
                      <option value="NOT_STARTED">Not Started</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="DONE">Done</option>
                    </Select>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        const res = await deleteMilestoneAction(business.id, m.id);
                        notify(res.ok, 'Milestone deleted', res.error);
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Add Milestone</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await addRoadmapMilestoneAction(business.id, {
                    title: msTitle,
                    description: msDesc,
                    phase: msPhase,
                    serviceId: msServiceId || undefined,
                  });
                  if (res.ok) {
                    setMsTitle('');
                    setMsDesc('');
                  }
                  notify(res.ok, 'Milestone added', res.error);
                }}
                className="space-y-3"
              >
                <Field label="Title" htmlFor="msTitle">
                  <Input
                    id="msTitle"
                    required
                    value={msTitle}
                    onChange={(e) => setMsTitle(e.target.value)}
                  />
                </Field>
                <Field label="Description" htmlFor="msDesc">
                  <Textarea id="msDesc" value={msDesc} onChange={(e) => setMsDesc(e.target.value)} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Phase" htmlFor="msPhase">
                    <Select
                      id="msPhase"
                      value={msPhase}
                      onChange={(e) => setMsPhase(e.target.value as RoadmapPhase)}
                    >
                      <option value="FOUNDATION">Foundation</option>
                      <option value="VISIBILITY">Visibility</option>
                      <option value="SALES">Sales</option>
                      <option value="SCALE">Scale</option>
                    </Select>
                  </Field>
                  <Field label="Linked Service" htmlFor="msSvc">
                    <Select
                      id="msSvc"
                      value={msServiceId}
                      onChange={(e) => setMsServiceId(e.target.value)}
                    >
                      <option value="">None</option>
                      {services.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nameEn}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <Button type="submit" variant="primary">
                  Add to Roadmap
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TASKS & DELIVERABLES */}
        <TabsContent value="tasks" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Assign Task to Team</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await createTaskAction(business.id, {
                    title: taskTitle,
                    specialty: taskSpec,
                    assignedToId: taskAssignee || undefined,
                  });
                  if (res.ok) setTaskTitle('');
                  notify(res.ok, 'Task created', res.error);
                }}
                className="space-y-3"
              >
                <Field label="Task Title" htmlFor="tTitle">
                  <Input
                    id="tTitle"
                    required
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                  />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Specialty" htmlFor="tSpec">
                    <Select
                      id="tSpec"
                      value={taskSpec}
                      onChange={(e) => setTaskSpec(e.target.value as TeamSpecialty)}
                    >
                      <option value="DESIGNER">Designer</option>
                      <option value="VIDEOGRAPHER">Videographer</option>
                      <option value="ADS_SPECIALIST">Ads Specialist</option>
                      <option value="DEVELOPER">Developer</option>
                      <option value="CONTENT_MANAGER">Content Manager</option>
                      <option value="LOGISTICS">Logistics</option>
                    </Select>
                  </Field>
                  <Field label="Assign To" htmlFor="tUser">
                    <Select
                      id="tUser"
                      value={taskAssignee}
                      onChange={(e) => setTaskAssignee(e.target.value)}
                    >
                      <option value="">Any matching specialist</option>
                      {teamMembers.map((tm) => (
                        <option key={tm.id} value={tm.id}>
                          {tm.name} ({tm.specialty})
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <Button type="submit" variant="primary">
                  Create Task
                </Button>
              </form>

              <div className="divide-y divide-mist border-t border-mist pt-2">
                {tasks.map((t) => (
                  <div key={t.id} className="flex items-center justify-between py-2 text-xs">
                    <div>
                      <p className="font-medium text-navy">{t.title}</p>
                      <p className="text-muted">
                        {t.specialty} · {t.assigneeName || 'Unassigned'}
                      </p>
                    </div>
                    <StatusBadge status={t.status} />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Upload Deliverable for Client Approval</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await createDeliverableAction({
                    businessId: business.id,
                    serviceRequestId: delivReqId,
                    title: delivTitle,
                    type: delivType,
                    url: delivUrl,
                  });
                  if (res.ok) {
                    setDelivTitle('');
                    setDelivUrl('');
                  }
                  notify(res.ok, 'Deliverable sent to owner', res.error);
                }}
                className="space-y-3"
              >
                <Field label="Title" htmlFor="dTitle">
                  <Input
                    id="dTitle"
                    required
                    value={delivTitle}
                    onChange={(e) => setDelivTitle(e.target.value)}
                  />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Type" htmlFor="dType">
                    <Select
                      id="dType"
                      value={delivType}
                      onChange={(e) =>
                        setDelivType(e.target.value as 'IMAGE' | 'DOCUMENT' | 'VIDEO_LINK')
                      }
                    >
                      <option value="IMAGE">Image (PNG/JPG)</option>
                      <option value="DOCUMENT">Document (PDF)</option>
                      <option value="VIDEO_LINK">Video Link (Drive/YouTube)</option>
                    </Select>
                  </Field>
                  <Field label="Link to Request" htmlFor="dReq">
                    <Select
                      id="dReq"
                      value={delivReqId}
                      onChange={(e) => setDelivReqId(e.target.value)}
                    >
                      <option value="">General deliverable</option>
                      {requests.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.serviceName}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <Field label="File or Video URL">
                  {delivType === 'VIDEO_LINK' ? (
                    <Input
                      required
                      placeholder="https://drive.google.com/..."
                      value={delivUrl}
                      onChange={(e) => setDelivUrl(e.target.value)}
                    />
                  ) : (
                    <FileUploadField value={delivUrl} onChange={setDelivUrl} />
                  )}
                </Field>
                <Button type="submit" variant="primary">
                  Publish Deliverable
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* CONTENT, ADS, PRODUCTS */}
        <TabsContent value="growth" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Schedule Content Post</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await createContentPostAction({
                    businessId: business.id,
                    title: postTitle,
                    caption: postCaption,
                    scheduledDate: postDate,
                    status: 'AWAITING_APPROVAL',
                  });
                  if (res.ok) {
                    setPostTitle('');
                    setPostCaption('');
                  }
                  notify(res.ok, 'Content post added', res.error);
                }}
                className="space-y-3"
              >
                <Field label="Post Title" htmlFor="pTitle">
                  <Input
                    id="pTitle"
                    required
                    value={postTitle}
                    onChange={(e) => setPostTitle(e.target.value)}
                  />
                </Field>
                <Field label="Scheduled Date" htmlFor="pDate">
                  <Input
                    id="pDate"
                    type="date"
                    required
                    value={postDate}
                    onChange={(e) => setPostDate(e.target.value)}
                  />
                </Field>
                <Field label="Caption" htmlFor="pCap">
                  <Textarea
                    id="pCap"
                    required
                    value={postCaption}
                    onChange={(e) => setPostCaption(e.target.value)}
                  />
                </Field>
                <Button type="submit" variant="primary">
                  Send for Owner Approval
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Meta Ad Campaigns & Metrics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await createAdCampaignAction({
                    businessId: business.id,
                    name: campName,
                    objective: campObj,
                    budget: Number(campBudget),
                    startDate: new Date().toISOString().slice(0, 10),
                  });
                  if (res.ok) setCampName('');
                  notify(res.ok, 'Campaign created', res.error);
                }}
                className="space-y-2 border-b border-mist pb-4"
              >
                <p className="text-xs font-semibold text-navy">New Campaign</p>
                <Input
                  required
                  placeholder="Campaign Name"
                  value={campName}
                  onChange={(e) => setCampName(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    required
                    placeholder="Objective"
                    value={campObj}
                    onChange={(e) => setCampObj(e.target.value)}
                  />
                  <Input
                    required
                    type="number"
                    placeholder="Budget (PKR)"
                    value={campBudget}
                    onChange={(e) => setCampBudget(e.target.value)}
                  />
                </div>
                <Button type="submit" variant="secondary" size="sm">
                  Create Campaign
                </Button>
              </form>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await addAdMetricEntryAction({
                    businessId: business.id,
                    campaignId: metricCampId,
                    entryDate: new Date().toISOString().slice(0, 10),
                    spend: Number(metricSpend),
                    reach: Number(metricReach),
                    clicks: Number(metricClicks),
                    messages: Number(metricMsgs),
                    orders: Number(metricOrders),
                  });
                  if (res.ok) {
                    setMetricSpend('');
                    setMetricReach('');
                    setMetricClicks('');
                    setMetricMsgs('');
                    setMetricOrders('');
                  }
                  notify(res.ok, 'Ad metrics logged', res.error);
                }}
                className="space-y-2"
              >
                <p className="text-xs font-semibold text-navy">Log Metrics Entry</p>
                <Select
                  value={metricCampId}
                  onChange={(e) => setMetricCampId(e.target.value)}
                >
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
                <div className="grid grid-cols-3 gap-2">
                  <Input
                    type="number"
                    required
                    placeholder="Spend"
                    value={metricSpend}
                    onChange={(e) => setMetricSpend(e.target.value)}
                  />
                  <Input
                    type="number"
                    required
                    placeholder="Reach"
                    value={metricReach}
                    onChange={(e) => setMetricReach(e.target.value)}
                  />
                  <Input
                    type="number"
                    required
                    placeholder="Clicks"
                    value={metricClicks}
                    onChange={(e) => setMetricClicks(e.target.value)}
                  />
                  <Input
                    type="number"
                    required
                    placeholder="Msgs"
                    value={metricMsgs}
                    onChange={(e) => setMetricMsgs(e.target.value)}
                  />
                  <Input
                    type="number"
                    required
                    placeholder="Orders"
                    value={metricOrders}
                    onChange={(e) => setMetricOrders(e.target.value)}
                  />
                </div>
                <Button type="submit" variant="primary" size="sm" disabled={!metricCampId}>
                  Add Ad Metric
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Product Evaluation Notes</CardTitle>
            </CardHeader>
            <CardContent>
              {products.length === 0 ? (
                <p className="text-sm text-muted">No products added by owner yet.</p>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const p = products.find((x) => x.id === evalProdId);
                    if (!p) return;
                    const res = await upsertProductAction(
                      business.id,
                      {
                        name: p.name,
                        price: p.price,
                        cost: p.cost,
                        photoStatus: p.photoStatus,
                        evaluationNotes: evalNotes,
                      },
                      p.id,
                    );
                    if (res.ok) setEvalNotes('');
                    notify(res.ok, 'Evaluation note saved', res.error);
                  }}
                  className="space-y-3"
                >
                  <Select value={evalProdId} onChange={(e) => setEvalProdId(e.target.value)}>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (Price PKR {p.price} / Cost PKR {p.cost})
                      </option>
                    ))}
                  </Select>
                  <Textarea
                    required
                    placeholder="Pricing advice, photo quality notes, packaging guidance..."
                    value={evalNotes}
                    onChange={(e) => setEvalNotes(e.target.value)}
                  />
                  <Button type="submit" variant="primary" size="sm">
                    Save Evaluation Note
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* SUPPLIERS, ORDERS, BILLING */}
        <TabsContent value="ops" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Add Supplier on Behalf ({suppliers.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await upsertSupplierAction(business.id, {
                    name: supName,
                    item: supItem,
                    price: Number(supPrice),
                    leadTime: '4 days',
                    reliabilityScore: 4,
                    status: 'ACTIVE',
                  });
                  if (res.ok) {
                    setSupName('');
                    setSupItem('');
                    setSupPrice('');
                  }
                  notify(res.ok, 'Supplier saved', res.error);
                }}
                className="space-y-2"
              >
                <Input
                  required
                  placeholder="Supplier Name"
                  value={supName}
                  onChange={(e) => setSupName(e.target.value)}
                />
                <Input
                  required
                  placeholder="Item / Material"
                  value={supItem}
                  onChange={(e) => setSupItem(e.target.value)}
                />
                <Input
                  required
                  type="number"
                  placeholder="Unit Price (PKR)"
                  value={supPrice}
                  onChange={(e) => setSupPrice(e.target.value)}
                />
                <Button type="submit" variant="secondary" size="sm">
                  Add Supplier
                </Button>
              </form>

              <div className="mt-4 divide-y divide-mist border-t border-mist pt-2">
                {suppliers.map((s) => (
                  <div key={s.id} className="flex justify-between py-2 text-xs">
                    <span>
                      <strong>{s.name}</strong> — {s.item}
                    </span>
                    <StatusBadge status={s.status} />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Add Order Record ({orders.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await createOrderRecordAction(business.id, {
                    orderRef: ordRef,
                    customerFirstName: ordCust,
                    city: ordCity,
                    itemsSummary: ordItems,
                    amount: Number(ordAmt),
                    isCod: true,
                    status: 'PLACED',
                  });
                  if (res.ok) {
                    setOrdRef('');
                    setOrdCust('');
                    setOrdCity('');
                    setOrdItems('');
                    setOrdAmt('');
                  }
                  notify(res.ok, 'Order logged', res.error);
                }}
                className="space-y-2"
              >
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    required
                    placeholder="Order Ref"
                    value={ordRef}
                    onChange={(e) => setOrdRef(e.target.value)}
                  />
                  <Input
                    required
                    placeholder="Customer First Name"
                    value={ordCust}
                    onChange={(e) => setOrdCust(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    required
                    placeholder="City"
                    value={ordCity}
                    onChange={(e) => setOrdCity(e.target.value)}
                  />
                  <Input
                    required
                    type="number"
                    placeholder="Amount (PKR)"
                    value={ordAmt}
                    onChange={(e) => setOrdAmt(e.target.value)}
                  />
                </div>
                <Input
                  required
                  placeholder="Items Summary"
                  value={ordItems}
                  onChange={(e) => setOrdItems(e.target.value)}
                />
                <Button type="submit" variant="secondary" size="sm">
                  Record Order
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Invoices & Payment Confirmations</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-6 md:grid-cols-2">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await createInvoiceAction({
                    businessId: business.id,
                    title: invTitle,
                    amount: Number(invAmt),
                    dueDate: invDue,
                    status: 'ISSUED',
                  });
                  if (res.ok) {
                    setInvTitle('');
                    setInvAmt('');
                  }
                  notify(res.ok, 'Invoice issued', res.error);
                }}
                className="space-y-3"
              >
                <p className="text-xs font-semibold text-navy">Issue New Invoice</p>
                <Input
                  required
                  placeholder="Invoice Title"
                  value={invTitle}
                  onChange={(e) => setInvTitle(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    required
                    type="number"
                    placeholder="Amount (PKR)"
                    value={invAmt}
                    onChange={(e) => setInvAmt(e.target.value)}
                  />
                  <Input
                    required
                    type="date"
                    value={invDue}
                    onChange={(e) => setInvDue(e.target.value)}
                  />
                </div>
                <Button type="submit" variant="primary" size="sm">
                  Issue Invoice
                </Button>
              </form>

              <div className="divide-y divide-mist">
                {invoices.map((inv) => (
                  <div key={inv.id} className="space-y-2 py-2.5 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-navy">
                        {inv.invoiceNumber} · PKR {inv.amount.toLocaleString()}
                      </span>
                      <StatusBadge status={inv.status} />
                    </div>
                    {inv.claims
                      .filter((c) => c.status === 'PENDING')
                      .map((c) => (
                        <div
                          key={c.id}
                          className="flex items-center justify-between rounded border border-mist bg-page p-2 text-xs"
                        >
                          <span>Claim: {c.referenceNote}</span>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={async () => {
                              const res = await confirmPaymentClaimAction(
                                business.id,
                                c.id,
                                true,
                              );
                              notify(res.ok, 'Payment confirmed', res.error);
                            }}
                          >
                            Confirm Paid
                          </Button>
                        </div>
                      ))}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* MESSAGES & WEEKLY SUMMARY */}
        <TabsContent value="messages" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Client Thread</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="max-h-72 space-y-2 overflow-y-auto rounded border border-mist bg-page p-3">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded border p-2.5 text-xs ${
                      m.senderId === currentUserId
                        ? 'border-navy bg-navy text-white'
                        : 'border-mist bg-surface text-ink'
                    }`}
                  >
                    <p className="opacity-75">
                      {m.senderName} · {format(new Date(m.createdAt), 'MMM d, h:mm a')}
                    </p>
                    <p className="mt-1">{m.body}</p>
                  </div>
                ))}
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!msgBody.trim()) return;
                  await messagingTransport.sendMessage({
                    businessId: business.id,
                    body: msgBody.trim(),
                  });
                  setMsgBody('');
                  await mutateMessages();
                }}
                className="flex gap-2"
              >
                <Input
                  value={msgBody}
                  onChange={(e) => setMsgBody(e.target.value)}
                  placeholder="Reply to owner..."
                />
                <Button type="submit" variant="primary">
                  Send
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Post Weekly Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await postWeeklySummaryAction(business.id, {
                    summary: weeklySummary,
                    highlightsText: weeklyHighlights,
                  });
                  if (res.ok) {
                    setWeeklySummary('');
                    setWeeklyHighlights('');
                  }
                  notify(res.ok, 'Weekly summary posted to owner dashboard', res.error);
                }}
                className="space-y-3"
              >
                <Field label="Summary" htmlFor="wSum">
                  <Textarea
                    id="wSum"
                    required
                    placeholder="Key wins and progress this week..."
                    value={weeklySummary}
                    onChange={(e) => setWeeklySummary(e.target.value)}
                  />
                </Field>
                <Field label="Highlights (one per line)" htmlFor="wHigh">
                  <Textarea
                    id="wHigh"
                    placeholder="Uploaded summer shoot batch&#10;Negotiated backup box supplier"
                    value={weeklyHighlights}
                    onChange={(e) => setWeeklyHighlights(e.target.value)}
                  />
                </Field>
                <Button type="submit" variant="primary">
                  Post Weekly Summary
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
