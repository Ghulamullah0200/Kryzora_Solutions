'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateSiteSettingsAction } from '@/actions/staff-actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';

export function AdminSettingsClient({
  initial,
}: {
  initial: {
    publicWhatsapp: string;
    publicEmail: string;
    showPublicContact: boolean;
    paymentInstructions: string;
    defaultRevisionRounds: number;
  };
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [publicWhatsapp, setPublicWhatsapp] = useState(initial.publicWhatsapp);
  const [publicEmail, setPublicEmail] = useState(initial.publicEmail);
  const [showPublicContact, setShowPublicContact] = useState(initial.showPublicContact);
  const [paymentInstructions, setPaymentInstructions] = useState(initial.paymentInstructions);
  const [defaultRevisionRounds, setDefaultRevisionRounds] = useState(
    String(initial.defaultRevisionRounds),
  );
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateSiteSettingsAction({
        publicWhatsapp,
        publicEmail,
        showPublicContact,
        paymentInstructions,
        defaultRevisionRounds: Number(defaultRevisionRounds) || 3,
      });
      toast({
        title: res.ok ? 'Site settings updated' : 'Update failed',
        description: res.error,
        tone: res.ok ? 'success' : 'danger',
      });
      if (res.ok) router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-navy">Site Settings</h1>
        <p className="mt-1 text-sm text-muted">
          Control public contact visibility, billing payment instructions, and default deliverable
          revision rounds.
        </p>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Platform Configuration</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <Field label="Public Support Email (optional)" htmlFor="pubEmail">
              <Input
                id="pubEmail"
                value={publicEmail}
                onChange={(e) => setPublicEmail(e.target.value)}
                placeholder="support@yourdomain.com"
              />
            </Field>
            <Field label="Public WhatsApp Number (optional)" htmlFor="pubWa">
              <Input
                id="pubWa"
                value={publicWhatsapp}
                onChange={(e) => setPublicWhatsapp(e.target.value)}
                placeholder="+92..."
              />
            </Field>
            <label className="flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={showPublicContact}
                onChange={(e) => setShowPublicContact(e.target.checked)}
                className="h-4 w-4 accent-bronze"
              />
              <span>Show public support email & WhatsApp on the Contact Us page</span>
            </label>
            <Field label="Payment Instructions (shown on Owner Billing page)" htmlFor="payInst">
              <Textarea
                id="payInst"
                required
                value={paymentInstructions}
                onChange={(e) => setPaymentInstructions(e.target.value)}
              />
            </Field>
            <Field label="Default Free Revision Rounds" htmlFor="revRounds">
              <Input
                id="revRounds"
                type="number"
                min={1}
                max={10}
                value={defaultRevisionRounds}
                onChange={(e) => setDefaultRevisionRounds(e.target.value)}
              />
            </Field>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Site Settings'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
