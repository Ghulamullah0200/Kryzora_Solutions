export interface ChatMessageDTO {
  id: string;
  businessId: string;
  threadId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  body: string;
  attachmentUrl: string | null;
  attachmentName: string | null;
  readByOwner: boolean;
  readByStaff: boolean;
  createdAt: string;
}

export interface MessagingTransport {
  readonly mode: 'polling' | 'realtime';
  readonly pollIntervalMs: number;
  fetchMessages(businessId: string): Promise<ChatMessageDTO[]>;
  sendMessage(input: {
    businessId: string;
    body: string;
    attachmentUrl?: string;
    attachmentName?: string;
  }): Promise<ChatMessageDTO>;
}

/**
 * Default Vercel-compatible SWR polling transport (10s interval).
 * Can be swapped for Pusher or Ably without changing UI components.
 */
export class PollingMessagingTransport implements MessagingTransport {
  readonly mode = 'polling' as const;
  readonly pollIntervalMs = 10_000;

  async fetchMessages(businessId: string): Promise<ChatMessageDTO[]> {
    const res = await fetch(`/api/messages?businessId=${encodeURIComponent(businessId)}`, {
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error('Failed to load messages');
    }
    const data = (await res.json()) as { messages: ChatMessageDTO[] };
    return data.messages;
  }

  async sendMessage(input: {
    businessId: string;
    body: string;
    attachmentUrl?: string;
    attachmentName?: string;
  }): Promise<ChatMessageDTO> {
    const res = await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(err.error || 'Failed to send message');
    }
    const data = (await res.json()) as { message: ChatMessageDTO };
    return data.message;
  }
}

export const messagingTransport: MessagingTransport = new PollingMessagingTransport();
