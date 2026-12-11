'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { upsertSupplierAction } from '@/actions/dashboard-actions';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';

export interface SupplierDTO {
  id: string;
  name: string;
  item: string;
  price: number;
  unit: string;
  leadTime: string;
  reliabilityScore: number;
  status: string;
  notes: string | null;
  lastUpdatedName: string | null;
}

export function SuppliersClient({
  businessId,
  suppliers,
}: {
  businessId: string;
  suppliers: SupplierDTO[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [item, setItem] = useState('');
  const [price, setPrice] = useState('');
  const [unit, setUnit] = useState('unit');
  const [leadTime, setLeadTime] = useState('3 days');
  const [reliabilityScore, setReliabilityScore] = useState('4');
  const [status, setStatus] = useState('ACTIVE');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await upsertSupplierAction(businessId, {
        name,
        item,
        price: Number(price),
        unit,
        leadTime,
        reliabilityScore: Number(reliabilityScore),
        status,
        notes,
      });
      if (!res.ok) {
        toast({ title: 'Could not save supplier', description: res.error, tone: 'danger' });
        return;
      }
      toast({ title: 'Supplier added', tone: 'success' });
      setOpen(false);
      setName('');
      setItem('');
      setPrice('');
      setNotes('');
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-navy">Suppliers</h1>
          <p className="mt-1 text-sm text-muted">
            Primary and backup vendors managed by you and your Kryzora team.
          </p>
        </div>
        <Button variant="primary" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" strokeWidth={1.5} />
          <span>Add Supplier</span>
        </Button>
      </div>

      {suppliers.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted">
            No suppliers logged yet. Add a vendor or request Supplier Management so your team can
            source verified options.
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="hidden md:block">
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-mist bg-page text-xs text-muted">
                  <tr>
                    <th className="px-4 py-3">Supplier</th>
                    <th className="px-4 py-3">Item</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Lead Time</th>
                    <th className="px-4 py-3">Reliability</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Updated By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-mist">
                  {suppliers.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-3 font-medium text-navy">
                        {s.name}
                        {s.notes ? <p className="text-xs font-normal text-muted">{s.notes}</p> : null}
                      </td>
                      <td className="px-4 py-3">{s.item}</td>
                      <td className="px-4 py-3">
                        PKR {s.price.toLocaleString()} / {s.unit}
                      </td>
                      <td className="px-4 py-3">{s.leadTime}</td>
                      <td className="px-4 py-3">{s.reliabilityScore} / 5</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="px-4 py-3 text-xs text-muted">{s.lastUpdatedName || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <div className="space-y-3 md:hidden">
            {suppliers.map((s) => (
              <Card key={s.id}>
                <CardContent className="space-y-2 p-4 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-navy">{s.name}</p>
                      <p className="text-xs text-muted">{s.item}</p>
                    </div>
                    <StatusBadge status={s.status} />
                  </div>
                  <p className="text-xs text-ink">
                    PKR {s.price.toLocaleString()} / {s.unit} &middot; Lead: {s.leadTime} &middot;
                    Score: {s.reliabilityScore}/5
                  </p>
                  {s.notes ? <p className="text-xs text-muted">{s.notes}</p> : null}
                  {s.lastUpdatedName ? (
                    <p className="text-[11px] text-muted">Updated by {s.lastUpdatedName}</p>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Add Supplier">
          <form onSubmit={handleCreate} className="space-y-4">
            <Field label="Supplier Name" htmlFor="supName">
              <Input id="supName" required value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Item / Material" htmlFor="supItem">
              <Input id="supItem" required value={item} onChange={(e) => setItem(e.target.value)} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Price (PKR)" htmlFor="supPrice">
                <Input
                  id="supPrice"
                  type="number"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </Field>
              <Field label="Unit" htmlFor="supUnit">
                <Input id="supUnit" required value={unit} onChange={(e) => setUnit(e.target.value)} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Lead Time" htmlFor="supLead">
                <Input
                  id="supLead"
                  required
                  value={leadTime}
                  onChange={(e) => setLeadTime(e.target.value)}
                />
              </Field>
              <Field label="Reliability (1-5)" htmlFor="supScore">
                <Select
                  id="supScore"
                  value={reliabilityScore}
                  onChange={(e) => setReliabilityScore(e.target.value)}
                >
                  <option value="5">5 - Very Reliable</option>
                  <option value="4">4 - Good</option>
                  <option value="3">3 - Average</option>
                  <option value="2">2 - Inconsistent</option>
                  <option value="1">1 - Poor</option>
                </Select>
              </Field>
            </div>
            <Field label="Status" htmlFor="supStatus">
              <Select id="supStatus" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="ACTIVE">Active</option>
                <option value="BACKUP">Backup</option>
                <option value="UNDER_NEGOTIATION">Under Negotiation</option>
                <option value="DROPPED">Dropped</option>
              </Select>
            </Field>
            <Field label="Notes (optional)" htmlFor="supNotes">
              <Textarea id="supNotes" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Supplier'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
