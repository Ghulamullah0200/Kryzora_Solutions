'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  reassignFocalPersonAction,
  setUserAccountStatusAction,
} from '@/actions/staff-actions';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';

export interface AdminBusinessDTO {
  id: string;
  businessName: string;
  city: string;
  category: string;
  stage: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string | null;
  ownerStatus: 'ACTIVE' | 'RESTRICTED' | 'BLOCKED';
  ownerStatusReason: string | null;
  focalPersonId: string | null;
  focalPersonName: string | null;
}

export function AdminBusinessesClient({
  businesses,
  focalPersons,
}: {
  businesses: AdminBusinessDTO[];
  focalPersons: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [query, setQuery] = useState('');
  const [statusModalUser, setStatusModalUser] = useState<{
    userId: string;
    name: string;
    targetStatus: 'RESTRICTED' | 'BLOCKED';
  } | null>(null);
  const [reason, setReason] = useState('');

  const filtered = businesses.filter((b) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      b.businessName.toLowerCase().includes(q) ||
      b.ownerName.toLowerCase().includes(q) ||
      b.city.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-navy">Businesses</h1>
          <p className="mt-1 text-sm text-muted">
            Reassign Focal Persons, inspect workspaces, and manage owner account status.
          </p>
        </div>
        <div className="w-full sm:w-64">
          <Input
            placeholder="Search business, owner, city..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((b) => (
          <Card key={b.id}>
            <CardContent className="flex flex-col justify-between gap-4 p-4 lg:flex-row lg:items-center">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/focal/businesses/${b.id}`}
                    className="font-serif text-lg font-semibold text-navy hover:underline"
                  >
                    {b.businessName}
                  </Link>
                  <StatusBadge status={b.ownerStatus} />
                </div>
                <p className="text-xs text-muted">
                  Owner: {b.ownerName} ({b.ownerEmail || 'Phone account'}) &middot; {b.city} &middot;{' '}
                  {b.category} &middot; {b.stage.replace(/_/g, ' ')}
                </p>
                {b.ownerStatusReason ? (
                  <p className="text-xs text-danger">Status reason: {b.ownerStatusReason}</p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={b.focalPersonId ?? ''}
                  onChange={async (e) => {
                    if (!e.target.value) return;
                    const res = await reassignFocalPersonAction(b.id, e.target.value);
                    toast({
                      title: res.ok ? 'Focal Person reassigned' : 'Reassign failed',
                      description: res.error,
                      tone: res.ok ? 'success' : 'danger',
                    });
                    if (res.ok) router.refresh();
                  }}
                  className="min-h-[40px] w-48 py-1 text-xs"
                  aria-label={`Assign focal person for ${b.businessName}`}
                >
                  <option value="">Unassigned</option>
                  {focalPersons.map((fp) => (
                    <option key={fp.id} value={fp.id}>
                      Focal: {fp.name}
                    </option>
                  ))}
                </Select>

                {b.ownerStatus === 'ACTIVE' ? (
                  <>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setStatusModalUser({
                          userId: b.ownerId,
                          name: b.ownerName,
                          targetStatus: 'RESTRICTED',
                        })
                      }
                    >
                      Restrict
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() =>
                        setStatusModalUser({
                          userId: b.ownerId,
                          name: b.ownerName,
                          targetStatus: 'BLOCKED',
                        })
                      }
                    >
                      Block
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={async () => {
                      const res = await setUserAccountStatusAction(b.ownerId, 'ACTIVE');
                      toast({
                        title: res.ok ? 'Account unblocked' : 'Action failed',
                        description: res.error,
                        tone: res.ok ? 'success' : 'danger',
                      });
                      if (res.ok) router.refresh();
                    }}
                  >
                    Restore Active
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={Boolean(statusModalUser)} onOpenChange={(o) => !o && setStatusModalUser(null)}>
        <DialogContent
          title={
            statusModalUser
              ? `${statusModalUser.targetStatus === 'BLOCKED' ? 'Block' : 'Restrict'} ${statusModalUser.name}`
              : 'Update Status'
          }
          description="A written reason is required and recorded in the audit log."
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!statusModalUser) return;
              const res = await setUserAccountStatusAction(
                statusModalUser.userId,
                statusModalUser.targetStatus,
                reason,
              );
              if (!res.ok) {
                toast({ title: 'Update failed', description: res.error, tone: 'danger' });
                return;
              }
              toast({ title: 'Account status updated', tone: 'success' });
              setStatusModalUser(null);
              setReason('');
              router.refresh();
            }}
            className="space-y-4"
          >
            <Field label="Reason" htmlFor="statusReason">
              <Textarea
                id="statusReason"
                required
                placeholder="State the operational or policy reason..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setStatusModalUser(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="danger">
                Confirm
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
