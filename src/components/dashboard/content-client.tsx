'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { Calendar as CalendarIcon, List } from 'lucide-react';
import { approveContentPostAction } from '@/actions/dashboard-actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';

export interface ContentPostDTO {
  id: string;
  scheduledDate: string;
  platform: string;
  title: string;
  caption: string;
  mediaUrl: string | null;
  status: string;
  ownerApproved: boolean;
  ownerComment: string | null;
}

export function ContentClient({
  businessId,
  posts,
}: {
  businessId: string;
  posts: ContentPostDTO[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [comments, setComments] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleDecision = async (postId: string, approved: boolean) => {
    setBusyId(postId);
    try {
      const res = await approveContentPostAction(businessId, postId, approved, comments[postId]);
      if (!res.ok) {
        toast({ title: 'Update failed', description: res.error, tone: 'danger' });
        return;
      }
      toast({
        title: approved ? 'Post approved & scheduled' : 'Edit requested on post',
        tone: 'success',
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-navy">Content Calendar</h1>
          <p className="mt-1 text-sm text-muted">
            Review upcoming Instagram and WhatsApp posts and approve captions before publishing.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={view === 'list' ? 'navy' : 'secondary'}
            size="sm"
            onClick={() => setView('list')}
          >
            <List className="h-4 w-4" strokeWidth={1.5} />
            <span>List</span>
          </Button>
          <Button
            variant={view === 'calendar' ? 'navy' : 'secondary'}
            size="sm"
            onClick={() => setView('calendar')}
          >
            <CalendarIcon className="h-4 w-4" strokeWidth={1.5} />
            <span>Calendar</span>
          </Button>
        </div>
      </div>

      {posts.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted">
            No planned posts yet. Once your Focal Person schedules drafts, you can review captions
            here.
          </CardContent>
        </Card>
      ) : view === 'calendar' ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <Card key={post.id}>
              <CardHeader className="py-3">
                <p className="text-xs font-semibold text-bronze">
                  {format(new Date(post.scheduledDate), 'EEE, MMM d')} &middot; {post.platform}
                </p>
                <CardTitle className="mt-1 text-base">{post.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 p-4">
                <StatusBadge status={post.status} />
                <p className="line-clamp-3 text-xs text-muted">{post.caption}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <Card key={post.id}>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-muted">
                      {format(new Date(post.scheduledDate), 'EEEE, MMM d, yyyy')} &middot;{' '}
                      {post.platform}
                    </p>
                    <CardTitle className="mt-0.5">{post.title}</CardTitle>
                  </div>
                  <StatusBadge status={post.status} />
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="rounded border border-mist bg-page p-3 text-sm text-ink">
                  {post.caption}
                </p>
                {post.mediaUrl ? (
                  <a
                    href={post.mediaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-xs font-medium text-bronze hover:underline"
                  >
                    View attached media
                  </a>
                ) : null}

                {post.status === 'AWAITING_APPROVAL' || !post.ownerApproved ? (
                  <div className="space-y-2 border-t border-mist pt-3">
                    <Input
                      placeholder="Optional caption feedback..."
                      value={comments[post.id] ?? ''}
                      onChange={(e) =>
                        setComments((prev) => ({ ...prev, [post.id]: e.target.value }))
                      }
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={busyId === post.id}
                        onClick={() => handleDecision(post.id, true)}
                      >
                        Approve Caption
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={busyId === post.id}
                        onClick={() => handleDecision(post.id, false)}
                      >
                        Request Edit
                      </Button>
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
