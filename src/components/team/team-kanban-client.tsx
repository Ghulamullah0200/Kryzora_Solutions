'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import type { TaskStatus } from '@prisma/client';
import {
  addTaskCommentAction,
  createDeliverableAction,
  updateTaskStatusAction,
} from '@/actions/staff-actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field, Input, Select } from '@/components/ui/input';
import { FileUploadField } from '@/components/ui/file-upload-field';
import { useToast } from '@/components/ui/toast';

export interface TeamTaskDTO {
  id: string;
  businessId: string;
  businessName: string;
  serviceRequestId: string | null;
  title: string;
  description: string | null;
  specialty: string;
  status: TaskStatus;
  dueDate: string | null;
  comments: Array<{ id: string; authorName: string; body: string; createdAt: string }>;
}

const COLUMNS: Array<{ status: TaskStatus; title: string }> = [
  { status: 'TODO', title: 'To Do' },
  { status: 'DOING', title: 'Doing' },
  { status: 'REVIEW', title: 'Review' },
  { status: 'DONE', title: 'Done' },
];

export function TeamKanbanClient({ tasks }: { tasks: TeamTaskDTO[] }) {
  const router = useRouter();
  const { toast } = useToast();

  const [selectedTask, setSelectedTask] = useState<TeamTaskDTO | null>(null);
  const [commentText, setCommentText] = useState('');
  const [delivTitle, setDelivTitle] = useState('');
  const [delivType, setDelivType] = useState<'IMAGE' | 'DOCUMENT' | 'VIDEO_LINK'>('IMAGE');
  const [delivUrl, setDelivUrl] = useState('');
  const [busy, setBusy] = useState(false);

  const handleStatusChange = async (taskId: string, status: TaskStatus) => {
    const res = await updateTaskStatusAction(taskId, status);
    if (!res.ok) {
      toast({ title: 'Could not update task', description: res.error, tone: 'danger' });
      return;
    }
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-navy">My Tasks</h1>
        <p className="mt-1 text-sm text-muted">
          Filtered by your assigned tasks and specialty. Move stages, upload deliverables, and
          coordinate with Focal Persons.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.status);
          return (
            <Card key={col.status} className="bg-page">
              <CardHeader className="bg-surface py-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">{col.title}</CardTitle>
                  <span className="rounded bg-mist-50 px-2 py-0.5 text-xs font-medium text-navy">
                    {colTasks.length}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 p-3">
                {colTasks.length === 0 ? (
                  <p className="py-6 text-center text-xs text-muted">No tasks</p>
                ) : (
                  colTasks.map((t) => (
                    <div
                      key={t.id}
                      className="space-y-2 rounded border border-mist bg-surface p-3 shadow-card"
                    >
                      <p className="text-xs font-semibold text-bronze">{t.businessName}</p>
                      <p className="text-sm font-medium text-navy">{t.title}</p>
                      {t.dueDate ? (
                        <p className="text-xs text-muted">
                          Due {format(new Date(t.dueDate), 'MMM d')}
                        </p>
                      ) : null}
                      <Select
                        value={t.status}
                        onChange={(e) => handleStatusChange(t.id, e.target.value as TaskStatus)}
                        className="min-h-[36px] py-1 text-xs"
                      >
                        <option value="TODO">To Do</option>
                        <option value="DOING">Doing</option>
                        <option value="REVIEW">Review</option>
                        <option value="DONE">Done</option>
                      </Select>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="w-full"
                        onClick={() => {
                          setSelectedTask(t);
                          setDelivTitle(t.title);
                        }}
                      >
                        Details & Upload ({t.comments.length})
                      </Button>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={Boolean(selectedTask)} onOpenChange={(o) => !o && setSelectedTask(null)}>
        <DialogContent
          title={selectedTask ? selectedTask.title : 'Task Details'}
          description={selectedTask ? `Business: ${selectedTask.businessName}` : undefined}
        >
          {selectedTask ? (
            <div className="space-y-5">
              {selectedTask.description ? (
                <p className="text-sm text-ink">{selectedTask.description}</p>
              ) : null}

              <div className="flex items-center gap-2">
                <StatusBadge status={selectedTask.status} />
                <span className="text-xs text-muted">{selectedTask.specialty}</span>
              </div>

              {/* Upload deliverable to task */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  try {
                    const res = await createDeliverableAction({
                      businessId: selectedTask.businessId,
                      serviceRequestId: selectedTask.serviceRequestId ?? '',
                      taskId: selectedTask.id,
                      title: delivTitle,
                      type: delivType,
                      url: delivUrl,
                    });
                    if (!res.ok) {
                      toast({ title: 'Upload failed', description: res.error, tone: 'danger' });
                      return;
                    }
                    toast({ title: 'Deliverable uploaded for client review', tone: 'success' });
                    setDelivUrl('');
                    setSelectedTask(null);
                    router.refresh();
                  } finally {
                    setBusy(false);
                  }
                }}
                className="space-y-3 rounded border border-mist bg-page p-3"
              >
                <p className="text-xs font-semibold text-navy">Upload Deliverable</p>
                <Field label="Deliverable Title" htmlFor="tdTitle">
                  <Input
                    id="tdTitle"
                    required
                    value={delivTitle}
                    onChange={(e) => setDelivTitle(e.target.value)}
                  />
                </Field>
                <Field label="Type" htmlFor="tdType">
                  <Select
                    id="tdType"
                    value={delivType}
                    onChange={(e) =>
                      setDelivType(e.target.value as 'IMAGE' | 'DOCUMENT' | 'VIDEO_LINK')
                    }
                  >
                    <option value="IMAGE">Image (PNG/JPG)</option>
                    <option value="DOCUMENT">Document (PDF)</option>
                    <option value="VIDEO_LINK">Video Link</option>
                  </Select>
                </Field>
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
                <Button type="submit" variant="primary" size="sm" disabled={busy}>
                  Submit Deliverable
                </Button>
              </form>

              {/* Comments */}
              <div className="space-y-3 border-t border-mist pt-3">
                <p className="text-xs font-semibold text-navy">Task Comments</p>
                <div className="max-h-40 space-y-2 overflow-y-auto">
                  {selectedTask.comments.map((c) => (
                    <div key={c.id} className="rounded border border-mist bg-page p-2 text-xs">
                      <span className="font-semibold text-navy">{c.authorName}: </span>
                      <span>{c.body}</span>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!commentText.trim()) return;
                    const res = await addTaskCommentAction(selectedTask.id, commentText);
                    if (res.ok) {
                      setCommentText('');
                      toast({ title: 'Comment added', tone: 'success' });
                      router.refresh();
                    }
                  }}
                  className="flex gap-2"
                >
                  <Input
                    placeholder="Add a task note..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                  />
                  <Button type="submit" variant="secondary" size="sm">
                    Post
                  </Button>
                </form>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
