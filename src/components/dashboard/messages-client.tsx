'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { Paperclip, PhoneCall, Send } from 'lucide-react';
import { messagingTransport, type ChatMessageDTO } from '@/lib/messaging/transport';
import { createCallbackRequestAction } from '@/actions/dashboard-actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { StatusBadge } from '@/components/ui/badge';
import { FileUploadField } from '@/components/ui/file-upload-field';
import { useToast } from '@/components/ui/toast';

export interface CallbackDTO {
  id: string;
  preferredDay: string;
  preferredTimeSlot: string;
  topic: string;
  status: string;
  createdAt: string;
}

export function MessagesClient({
  businessId,
  currentUserId,
  focalPersonName,
  initialMessages,
  callbacks,
  openCallbackOnLoad = false,
}: {
  businessId: string;
  currentUserId: string;
  focalPersonName: string;
  initialMessages: ChatMessageDTO[];
  callbacks: CallbackDTO[];
  openCallbackOnLoad?: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const { data: messages = initialMessages, mutate } = useSWR(
    ['messages', businessId],
    () => messagingTransport.fetchMessages(businessId),
    {
      fallbackData: initialMessages,
      refreshInterval: messagingTransport.pollIntervalMs,
    },
  );

  const [body, setBody] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [showAttach, setShowAttach] = useState(false);
  const [sending, setSending] = useState(false);

  const [callbackOpen, setCallbackOpen] = useState(openCallbackOnLoad);
  const [preferredDay, setPreferredDay] = useState('Tomorrow');
  const [preferredTimeSlot, setPreferredTimeSlot] = useState('2:00 PM - 3:00 PM');
  const [topic, setTopic] = useState('');
  const [savingCallback, setSavingCallback] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    try {
      await messagingTransport.sendMessage({
        businessId,
        body: body.trim(),
        attachmentUrl: attachmentUrl || undefined,
        attachmentName: attachmentName || undefined,
      });
      setBody('');
      setAttachmentUrl('');
      setAttachmentName('');
      setShowAttach(false);
      await mutate();
    } catch (err) {
      toast({
        title: 'Message failed',
        description: (err as Error).message,
        tone: 'danger',
      });
    } finally {
      setSending(false);
    }
  };

  const handleCallbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCallback(true);
    try {
      const res = await createCallbackRequestAction(businessId, {
        preferredDay,
        preferredTimeSlot,
        topic,
      });
      if (!res.ok) {
        toast({ title: 'Callback request failed', description: res.error, tone: 'danger' });
        return;
      }
      toast({
        title: 'Callback requested',
        description: 'Added to the top of your Focal Person’s queue.',
        tone: 'success',
      });
      setCallbackOpen(false);
      setTopic('');
      router.refresh();
    } finally {
      setSavingCallback(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-navy">Messages</h1>
          <p className="mt-1 text-sm text-muted">
            Direct thread with your Focal Person ({focalPersonName}). Updates every 10 seconds.
          </p>
        </div>
        <Button variant="secondary" onClick={() => setCallbackOpen(true)}>
          <PhoneCall className="h-4 w-4 text-bronze" strokeWidth={1.5} />
          <span>Request a callback</span>
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="flex h-[520px] flex-col p-0">
            <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
              {messages.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted">
                  No messages yet. Say hello to {focalPersonName} below.
                </p>
              ) : (
                messages.map((msg) => {
                  const mine = msg.senderId === currentUserId;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded border px-3.5 py-2.5 text-sm ${
                          mine
                            ? 'border-navy bg-navy text-white'
                            : 'border-mist bg-page text-ink'
                        }`}
                      >
                        <p className="text-[11px] opacity-75">
                          {msg.senderName} &middot; {format(new Date(msg.createdAt), 'MMM d, h:mm a')}
                        </p>
                        <p className="mt-1 whitespace-pre-wrap">{msg.body}</p>
                        {msg.attachmentUrl ? (
                          <a
                            href={msg.attachmentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`mt-2 inline-block text-xs underline ${
                              mine ? 'text-mist-100' : 'text-bronze'
                            }`}
                          >
                            {msg.attachmentName || 'View attachment'}
                          </a>
                        ) : null}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={handleSend} className="space-y-3 border-t border-mist bg-surface p-4">
              {showAttach ? (
                <FileUploadField
                  value={attachmentUrl}
                  onChange={setAttachmentUrl}
                  onFileMeta={(m) => setAttachmentName(m.fileName)}
                  placeholder="Optional image or document URL"
                />
              ) : null}
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => setShowAttach((s) => !s)}
                  aria-label="Attach file"
                >
                  <Paperclip className="h-4 w-4" strokeWidth={1.5} />
                </Button>
                <Input
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write a message to your Focal Person..."
                />
                <Button type="submit" variant="primary" disabled={sending || !body.trim()}>
                  <Send className="h-4 w-4" strokeWidth={1.5} />
                  <span className="hidden sm:inline">{sending ? '...' : 'Send'}</span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Callback Requests</CardTitle>
          </CardHeader>
          <CardContent>
            {callbacks.length === 0 ? (
              <p className="text-sm text-muted">
                Need a quick phone call? Use &ldquo;Request a callback&rdquo; to pick a time slot.
              </p>
            ) : (
              <div className="divide-y divide-mist">
                {callbacks.map((cb) => (
                  <div key={cb.id} className="space-y-1 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-navy">
                        {cb.preferredDay} · {cb.preferredTimeSlot}
                      </p>
                      <StatusBadge status={cb.status} />
                    </div>
                    <p className="text-xs text-muted">{cb.topic}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={callbackOpen} onOpenChange={setCallbackOpen}>
        <DialogContent
          title="Request a Callback"
          description="Your Focal Person will call you during your chosen window."
        >
          <form onSubmit={handleCallbackSubmit} className="space-y-4">
            <Field label="Preferred Day" htmlFor="preferredDay">
              <Select
                id="preferredDay"
                value={preferredDay}
                onChange={(e) => setPreferredDay(e.target.value)}
              >
                <option value="Today">Today</option>
                <option value="Tomorrow">Tomorrow</option>
                <option value="This Week">Within 2–3 days</option>
              </Select>
            </Field>
            <Field label="Preferred Time Slot" htmlFor="preferredTimeSlot">
              <Select
                id="preferredTimeSlot"
                value={preferredTimeSlot}
                onChange={(e) => setPreferredTimeSlot(e.target.value)}
              >
                <option value="10:00 AM - 12:00 PM">10:00 AM - 12:00 PM</option>
                <option value="2:00 PM - 3:00 PM">2:00 PM - 3:00 PM</option>
                <option value="4:00 PM - 6:00 PM">4:00 PM - 6:00 PM</option>
                <option value="6:30 PM - 8:00 PM">6:30 PM - 8:00 PM</option>
              </Select>
            </Field>
            <Field label="Topic" htmlFor="topic">
              <Textarea
                id="topic"
                required
                placeholder="What would you like to discuss?"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setCallbackOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={savingCallback}>
                {savingCallback ? 'Sending...' : 'Request Callback'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
