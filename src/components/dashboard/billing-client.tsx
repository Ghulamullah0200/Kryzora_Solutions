'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { submitPaymentClaimAction } from '@/actions/dashboard-actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field, Input } from '@/components/ui/input';
import { FileUploadField } from '@/components/ui/file-upload-field';
import { useToast } from '@/components/ui/toast';

export interface InvoiceDTO {
  id: string;
  invoiceNumber: string;
  title: string;
  amount: number;
  currency: string;
  dueDate: string;
  status: string;
  claims: Array<{
    id: string;
    amount: number;
    referenceNote: string | null;
    status: string;
    createdAt: string;
  }>;
}

export function BillingClient({
  businessId,
  packageName,
  packagePrice,
  paymentInstructions,
  invoices,
}: {
  businessId: string;
  packageName: string | null;
  packagePrice: number | null;
  paymentInstructions: string;
  invoices: InvoiceDTO[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [activeInvoice, setActiveInvoice] = useState<InvoiceDTO | null>(null);
  const [referenceNote, setReferenceNote] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInvoice) return;
    setSubmitting(true);
    try {
      const res = await submitPaymentClaimAction(businessId, {
        invoiceId: activeInvoice.id,
        amount: activeInvoice.amount,
        referenceNote,
        proofUrl,
      });
      if (!res.ok) {
        toast({ title: 'Could not submit claim', description: res.error, tone: 'danger' });
        return;
      }
      toast({
        title: 'Payment confirmation sent',
        description: 'Your Focal Person will verify and mark the invoice paid.',
        tone: 'success',
      });
      setActiveInvoice(null);
      setReferenceNote('');
      setProofUrl('');
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-navy">Billing & Invoices</h1>
        <p className="mt-1 text-sm text-muted">
          View your current package, payment instructions, and invoice status.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Current Package</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {packageName ? (
              <div>
                <p className="font-serif text-xl font-semibold text-navy">{packageName}</p>
                {packagePrice ? (
                  <p className="mt-1 text-muted">PKR {packagePrice.toLocaleString()} / month</p>
                ) : null}
              </div>
            ) : (
              <p className="text-muted">Pay-per-service (no active monthly retainer package).</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment Instructions</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-ink">{paymentInstructions}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Invoices</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-mist p-0">
          {invoices.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted">No invoices issued yet.</p>
          ) : (
            invoices.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:px-6"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-navy">
                      {inv.invoiceNumber} — {inv.title}
                    </p>
                    <StatusBadge status={inv.status} />
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {inv.currency} {inv.amount.toLocaleString()} &middot; Due{' '}
                    {format(new Date(inv.dueDate), 'MMM d, yyyy')}
                  </p>
                  {inv.claims.map((c) => (
                    <p key={c.id} className="mt-1 text-xs text-ink">
                      Payment claim ({c.status}): {c.referenceNote}
                    </p>
                  ))}
                </div>
                {inv.status === 'ISSUED' || inv.status === 'OVERDUE' ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setActiveInvoice(inv)}
                  >
                    I have paid
                  </Button>
                ) : null}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Dialog open={Boolean(activeInvoice)} onOpenChange={(o) => !o && setActiveInvoice(null)}>
        <DialogContent
          title={activeInvoice ? `Confirm Payment: ${activeInvoice.invoiceNumber}` : 'Confirm Payment'}
          description="Enter your bank/wallet transaction reference and optional screenshot proof."
        >
          <form onSubmit={handleSubmitClaim} className="space-y-4">
            <Field label="Transfer Reference / Transaction ID" htmlFor="refNote">
              <Input
                id="refNote"
                required
                placeholder="e.g. Raast TXN #492811"
                value={referenceNote}
                onChange={(e) => setReferenceNote(e.target.value)}
              />
            </Field>
            <Field label="Payment Receipt (optional, PNG/JPG/PDF max 4 MB)">
              <FileUploadField value={proofUrl} onChange={setProofUrl} />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setActiveInvoice(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Payment Confirmation'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
