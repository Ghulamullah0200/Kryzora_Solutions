'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { Download, Plus } from 'lucide-react';
import { createOrderRecordAction, updateOrderStatusAction } from '@/actions/dashboard-actions';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field, Input, Select } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';

export interface OrderDTO {
  id: string;
  orderRef: string;
  customerFirstName: string;
  city: string;
  itemsSummary: string;
  amount: number;
  isCod: boolean;
  courier: string | null;
  trackingNumber: string | null;
  status: 'PLACED' | 'PACKED' | 'DISPATCHED' | 'DELIVERED' | 'RETURNED';
  orderDate: string;
}

export function OrdersClient({
  businessId,
  orders,
  todayCount,
  todayTotal,
  weekCount,
  weekTotal,
}: {
  businessId: string;
  orders: OrderDTO[];
  todayCount: number;
  todayTotal: number;
  weekCount: number;
  weekTotal: number;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [open, setOpen] = useState(false);

  const [orderRef, setOrderRef] = useState('');
  const [customerFirstName, setCustomerFirstName] = useState('');
  const [city, setCity] = useState('');
  const [itemsSummary, setItemsSummary] = useState('');
  const [amount, setAmount] = useState('');
  const [isCod, setIsCod] = useState(true);
  const [courier, setCourier] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered =
    statusFilter === 'ALL' ? orders : orders.filter((o) => o.status === statusFilter);

  const handleAddOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await createOrderRecordAction(businessId, {
        orderRef,
        customerFirstName,
        city,
        itemsSummary,
        amount: Number(amount),
        isCod,
        courier,
        trackingNumber,
        status: 'PLACED',
      });
      if (!res.ok) {
        toast({ title: 'Could not add order', description: res.error, tone: 'danger' });
        return;
      }
      toast({ title: 'Order recorded', tone: 'success' });
      setOpen(false);
      setOrderRef('');
      setCustomerFirstName('');
      setCity('');
      setItemsSummary('');
      setAmount('');
      setCourier('');
      setTrackingNumber('');
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (orderId: string, nextStatus: OrderDTO['status']) => {
    const res = await updateOrderStatusAction(businessId, orderId, nextStatus);
    if (!res.ok) {
      toast({ title: 'Failed to update status', description: res.error, tone: 'danger' });
      return;
    }
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-navy">Orders & Delivery</h1>
          <p className="mt-1 text-sm text-muted">
            Log customer orders, COD amounts, courier tracking, and delivery status.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/api/export/orders?businessId=${encodeURIComponent(businessId)}`}>
            <Button variant="secondary" size="sm">
              <Download className="h-4 w-4" strokeWidth={1.5} />
              <span>Export CSV</span>
            </Button>
          </a>
          <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" strokeWidth={1.5} />
            <span>Add Order</span>
          </Button>
        </div>
      </div>

      {/* Totals */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">Today</p>
            <p className="mt-1 font-serif text-xl font-semibold text-navy">
              {todayCount} order{todayCount === 1 ? '' : 's'} &middot; PKR{' '}
              {todayTotal.toLocaleString()}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">Last 7 Days</p>
            <p className="mt-1 font-serif text-xl font-semibold text-navy">
              {weekCount} order{weekCount === 1 ? '' : 's'} &middot; PKR{' '}
              {weekTotal.toLocaleString()}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <div className="flex flex-wrap items-center gap-2">
        {['ALL', 'PLACED', 'PACKED', 'DISPATCHED', 'DELIVERED', 'RETURNED'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`min-h-[36px] rounded border px-3 py-1 text-xs font-medium ${
              statusFilter === st
                ? 'border-navy bg-navy text-white'
                : 'border-mist bg-surface text-ink hover:bg-mist-50'
            }`}
          >
            {st === 'ALL' ? 'All' : st}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted">
            No orders match this filter.
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="hidden md:block">
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-mist bg-page text-xs text-muted">
                  <tr>
                    <th className="px-4 py-3">Ref</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Courier</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-mist">
                  {filtered.map((o) => (
                    <tr key={o.id}>
                      <td className="px-4 py-3 font-medium text-navy">
                        {o.orderRef}
                        <p className="text-xs font-normal text-muted">
                          {format(new Date(o.orderDate), 'MMM d')}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {o.customerFirstName} ({o.city})
                      </td>
                      <td className="px-4 py-3 text-muted">{o.itemsSummary}</td>
                      <td className="px-4 py-3 font-medium">
                        PKR {o.amount.toLocaleString()}{' '}
                        <span className="text-xs text-muted">{o.isCod ? 'COD' : 'Prepaid'}</span>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {o.courier || '—'}
                        {o.trackingNumber ? <p className="text-muted">{o.trackingNumber}</p> : null}
                      </td>
                      <td className="px-4 py-3">
                        <Select
                          value={o.status}
                          onChange={(e) =>
                            handleStatusChange(o.id, e.target.value as OrderDTO['status'])
                          }
                          className="min-h-[36px] py-1 text-xs"
                        >
                          <option value="PLACED">Placed</option>
                          <option value="PACKED">Packed</option>
                          <option value="DISPATCHED">Dispatched</option>
                          <option value="DELIVERED">Delivered</option>
                          <option value="RETURNED">Returned</option>
                        </Select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <div className="space-y-3 md:hidden">
            {filtered.map((o) => (
              <Card key={o.id}>
                <CardContent className="space-y-2 p-4 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-navy">
                        {o.orderRef} · {o.customerFirstName}
                      </p>
                      <p className="text-xs text-muted">
                        {o.city} · {format(new Date(o.orderDate), 'MMM d')}
                      </p>
                    </div>
                    <StatusBadge status={o.status} />
                  </div>
                  <p className="text-xs text-ink">{o.itemsSummary}</p>
                  <p className="text-xs font-medium text-navy">
                    PKR {o.amount.toLocaleString()} ({o.isCod ? 'COD' : 'Prepaid'})
                    {o.courier ? ` · ${o.courier}` : ''}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Add Order Record">
          <form onSubmit={handleAddOrder} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Order Reference" htmlFor="orderRef">
                <Input
                  id="orderRef"
                  required
                  placeholder="ORD-2405"
                  value={orderRef}
                  onChange={(e) => setOrderRef(e.target.value)}
                />
              </Field>
              <Field label="Customer First Name" htmlFor="custName">
                <Input
                  id="custName"
                  required
                  value={customerFirstName}
                  onChange={(e) => setCustomerFirstName(e.target.value)}
                />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="City" htmlFor="orderCity">
                <Input
                  id="orderCity"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </Field>
              <Field label="Amount (PKR)" htmlFor="orderAmount">
                <Input
                  id="orderAmount"
                  type="number"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </Field>
            </div>
            <Field label="Items" htmlFor="itemsSummary">
              <Input
                id="itemsSummary"
                required
                placeholder="1x Cotton Kurti (M)"
                value={itemsSummary}
                onChange={(e) => setItemsSummary(e.target.value)}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Courier (optional)" htmlFor="courier">
                <Input
                  id="courier"
                  placeholder="TCS / Leopards / PostEx"
                  value={courier}
                  onChange={(e) => setCourier(e.target.value)}
                />
              </Field>
              <Field label="Tracking # (optional)" htmlFor="trackingNumber">
                <Input
                  id="trackingNumber"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={isCod}
                onChange={(e) => setIsCod(e.target.checked)}
                className="h-4 w-4 accent-bronze"
              />
              <span>Cash on Delivery (COD)</span>
            </label>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Order'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
