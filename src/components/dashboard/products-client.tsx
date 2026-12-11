'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { upsertProductAction } from '@/actions/dashboard-actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field, Input, Select } from '@/components/ui/input';
import { StatusBadge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/toast';

export interface ProductDTO {
  id: string;
  name: string;
  sku: string | null;
  price: number;
  cost: number;
  photoStatus: string;
  evaluationNotes: string | null;
}

export function ProductsClient({
  businessId,
  products,
}: {
  businessId: string;
  products: ProductDTO[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [price, setPrice] = useState('');
  const [cost, setCost] = useState('');
  const [photoStatus, setPhotoStatus] = useState('NEEDS_PHOTO');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await upsertProductAction(businessId, {
        name,
        sku,
        price: Number(price),
        cost: Number(cost),
        photoStatus,
      });
      if (!res.ok) {
        toast({ title: 'Could not save product', description: res.error, tone: 'danger' });
        return;
      }
      toast({ title: 'Product added', tone: 'success' });
      setOpen(false);
      setName('');
      setSku('');
      setPrice('');
      setCost('');
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-navy">Products & Evaluations</h1>
          <p className="mt-1 text-sm text-muted">
            Track selling price, unit cost, profit margin, photo readiness, and Kryzora team notes.
          </p>
        </div>
        <Button variant="primary" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" strokeWidth={1.5} />
          <span>Add Product</span>
        </Button>
      </div>

      {products.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted">
            No products listed yet. Add your top products so your Focal Person can evaluate pricing
            and photo readiness.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {products.map((p) => {
            const margin = p.price > 0 ? Math.round(((p.price - p.cost) / p.price) * 100) : 0;
            return (
              <Card key={p.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle>{p.name}</CardTitle>
                      {p.sku ? <p className="text-xs text-muted">SKU: {p.sku}</p> : null}
                    </div>
                    <StatusBadge
                      status={p.photoStatus}
                      tone={p.photoStatus === 'READY' ? 'success' : 'warning'}
                    />
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="grid grid-cols-3 gap-2 rounded border border-mist bg-page p-3 text-center">
                    <div>
                      <p className="text-xs text-muted">Price</p>
                      <p className="font-semibold text-navy">PKR {p.price.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted">Cost</p>
                      <p className="font-semibold text-ink">PKR {p.cost.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted">Margin</p>
                      <p className="font-semibold text-success">{margin}%</p>
                    </div>
                  </div>
                  {p.evaluationNotes ? (
                    <div className="rounded border border-mist bg-surface p-3">
                      <p className="text-xs font-semibold text-navy">Team Evaluation Notes</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted">{p.evaluationNotes}</p>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Add Product">
          <form onSubmit={handleSave} className="space-y-4">
            <Field label="Product Name" htmlFor="prodName">
              <Input
                id="prodName"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <Field label="SKU (optional)" htmlFor="prodSku">
              <Input id="prodSku" value={sku} onChange={(e) => setSku(e.target.value)} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Selling Price (PKR)" htmlFor="prodPrice">
                <Input
                  id="prodPrice"
                  type="number"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </Field>
              <Field label="Unit Cost (PKR)" htmlFor="prodCost">
                <Input
                  id="prodCost"
                  type="number"
                  required
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                />
              </Field>
            </div>
            <Field label="Photo Status" htmlFor="photoStatus">
              <Select
                id="photoStatus"
                value={photoStatus}
                onChange={(e) => setPhotoStatus(e.target.value)}
              >
                <option value="NEEDS_PHOTO">Needs Photos</option>
                <option value="SHOOT_SCHEDULED">Shoot Scheduled</option>
                <option value="READY">Ready</option>
              </Select>
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Product'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
