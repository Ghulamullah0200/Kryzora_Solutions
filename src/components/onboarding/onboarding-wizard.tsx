'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { saveOnboardingStepAction } from '@/actions/onboarding-actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Field, Input, Select } from '@/components/ui/input';
import { clsx } from 'clsx';

export interface OnboardingInitialData {
  onboardingStep: number;
  businessName: string;
  category: string;
  city: string;
  stage: string;
  salesChannels: string[];
  instagramHandle: string;
  whatsappInfo: string;
  facebookHandle: string;
  websiteUrl: string;
  productsCount: string;
  monthlyOrders: string;
  adBudgetRange: string;
  challenges: string[];
  goals: string[];
  interestedServices: string[];
  language: 'EN' | 'UR';
  preferredContactTime: string;
  ownerGender: string;
}

const CHALLENGES = [
  { id: 'not_enough_customers', label: 'Not enough customers' },
  { id: 'poor_product_content', label: 'Poor product photos or videos' },
  { id: 'delivery_problems', label: 'Delivery & courier problems' },
  { id: 'suppliers', label: 'Finding or managing reliable suppliers' },
  { id: 'ads', label: 'Running Meta / Instagram ads' },
  { id: 'pricing_and_profit', label: 'Pricing & profit margins' },
  { id: 'no_time_or_organization', label: 'No time or organization' },
];

const GOALS = [
  { id: 'increase_monthly_orders', label: 'Increase steady monthly orders' },
  { id: 'build_website', label: 'Launch a professional storefront website' },
  { id: 'automate_content', label: 'Consistent Instagram & WhatsApp content' },
  { id: 'reduce_returns', label: 'Reduce delivery delays & COD returns' },
  { id: 'better_suppliers', label: 'Secure backup suppliers & lower unit cost' },
];

export function OnboardingWizard({
  initial,
  services,
}: {
  initial: OnboardingInitialData;
  services: Array<{ slug: string; nameEn: string }>;
}) {
  const router = useRouter();
  const [step, setStep] = useState(Math.min(Math.max(initial.onboardingStep, 1), 6));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<OnboardingInitialData>(initial);

  const toggleInArray = (
    field: 'salesChannels' | 'challenges' | 'goals' | 'interestedServices',
    value: string,
  ) => {
    setForm((prev) => {
      const exists = prev[field].includes(value);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((v) => v !== value) : [...prev[field], value],
      };
    });
  };

  const handleNext = async () => {
    setError(null);
    setSaving(true);
    try {
      let payload: Record<string, unknown> = {};
      if (step === 1) {
        payload = {
          businessName: form.businessName,
          category: form.category,
          city: form.city,
          stage: form.stage,
        };
      } else if (step === 2) {
        payload = {
          salesChannels: form.salesChannels,
          instagramHandle: form.instagramHandle,
          whatsappInfo: form.whatsappInfo,
          facebookHandle: form.facebookHandle,
          websiteUrl: form.websiteUrl,
        };
      } else if (step === 3) {
        payload = {
          productsCount: form.productsCount === '' ? null : Number(form.productsCount),
          monthlyOrders: form.monthlyOrders === '' ? null : Number(form.monthlyOrders),
          adBudgetRange: form.adBudgetRange,
        };
      } else if (step === 4) {
        payload = { challenges: form.challenges };
      } else if (step === 5) {
        payload = {
          goals: form.goals,
          interestedServices: form.interestedServices,
        };
      } else if (step === 6) {
        payload = {
          language: form.language,
          preferredContactTime: form.preferredContactTime,
          ownerGender: form.ownerGender,
        };
      }

      const res = await saveOnboardingStepAction(step, payload);
      if (!res.ok) {
        setError(res.error ?? 'Please check the fields and try again.');
        return;
      }

      if (res.completed) {
        router.push('/dashboard/roadmap');
        router.refresh();
        return;
      }

      setStep((s) => Math.min(6, s + 1));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <div className="flex items-center justify-between text-xs font-medium text-muted">
          <span>Step {step} of 6</span>
          <span>{Math.round((step / 6) * 100)}%</span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded bg-mist">
          <div
            className="h-full bg-bronze transition-all"
            style={{ width: `${(step / 6) * 100}%` }}
          />
        </div>
      </div>

      <Card>
        <CardContent className="space-y-5 p-5 sm:p-6">
          {step === 1 ? (
            <>
              <h1 className="font-serif text-xl font-semibold text-navy">
                1. Tell us about your business
              </h1>
              <Field label="Business Name" htmlFor="businessName">
                <Input
                  id="businessName"
                  placeholder="e.g. Zariya Pret & Apparel"
                  value={form.businessName}
                  onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Category" htmlFor="category">
                  <Select
                    id="category"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    <option value="FASHION">Fashion & Clothing</option>
                    <option value="FOOD">Food & Home Bakery</option>
                    <option value="BEAUTY">Beauty & Skincare</option>
                    <option value="HANDMADE">Handmade & Crafts</option>
                    <option value="ELECTRONICS">Electronics & Accessories</option>
                    <option value="SERVICES">Services</option>
                    <option value="OTHER">Other</option>
                  </Select>
                </Field>
                <Field label="City" htmlFor="city">
                  <Input
                    id="city"
                    placeholder="Lahore, Karachi, Islamabad..."
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                  />
                </Field>
              </div>
              <Field label="Current Stage" htmlFor="stage">
                <Select
                  id="stage"
                  value={form.stage}
                  onChange={(e) => setForm({ ...form, stage: e.target.value })}
                >
                  <option value="IDEA_ONLY">Idea only (not launched yet)</option>
                  <option value="UNDER_6_MONTHS">Selling under 6 months</option>
                  <option value="SIX_TO_24_MONTHS">6 to 24 months</option>
                  <option value="OVER_2_YEARS">Over 2 years</option>
                </Select>
              </Field>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <h1 className="font-serif text-xl font-semibold text-navy">2. Where do you sell?</h1>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { id: 'instagram', label: 'Instagram' },
                  { id: 'whatsapp', label: 'WhatsApp Groups' },
                  { id: 'facebook', label: 'Facebook Page' },
                  { id: 'website', label: 'Website' },
                ].map((ch) => {
                  const selected = form.salesChannels.includes(ch.id);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => toggleInArray('salesChannels', ch.id)}
                      className={clsx(
                        'min-h-[44px] rounded border px-3 py-2 text-left text-sm font-medium transition-colors',
                        selected
                          ? 'border-bronze bg-bronze-soft text-navy'
                          : 'border-mist bg-surface text-ink hover:bg-mist-50',
                      )}
                    >
                      {ch.label}
                    </button>
                  );
                })}
              </div>
              <Field label="Instagram Handle (optional)" htmlFor="instagramHandle">
                <Input
                  id="instagramHandle"
                  placeholder="@yourbrand"
                  value={form.instagramHandle}
                  onChange={(e) => setForm({ ...form, instagramHandle: e.target.value })}
                />
              </Field>
              <Field label="WhatsApp Groups / Broadcast Note (optional)" htmlFor="whatsappInfo">
                <Input
                  id="whatsappInfo"
                  placeholder="e.g. 3 neighborhood groups, 1 broadcast list"
                  value={form.whatsappInfo}
                  onChange={(e) => setForm({ ...form, whatsappInfo: e.target.value })}
                />
              </Field>
              <Field label="Website URL (if you already have one)" htmlFor="websiteUrl">
                <Input
                  id="websiteUrl"
                  placeholder="https://..."
                  value={form.websiteUrl}
                  onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
                />
              </Field>
            </>
          ) : null}

          {step === 3 ? (
            <>
              <h1 className="font-serif text-xl font-semibold text-navy">
                3. Your numbers (approximate, optional)
              </h1>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Number of Products" htmlFor="productsCount">
                  <Input
                    id="productsCount"
                    type="number"
                    min={0}
                    placeholder="e.g. 25"
                    value={form.productsCount}
                    onChange={(e) => setForm({ ...form, productsCount: e.target.value })}
                  />
                </Field>
                <Field label="Monthly Orders" htmlFor="monthlyOrders">
                  <Input
                    id="monthlyOrders"
                    type="number"
                    min={0}
                    placeholder="e.g. 40"
                    value={form.monthlyOrders}
                    onChange={(e) => setForm({ ...form, monthlyOrders: e.target.value })}
                  />
                </Field>
              </div>
              <Field label="Monthly Ad Budget Range" htmlFor="adBudgetRange">
                <Select
                  id="adBudgetRange"
                  value={form.adBudgetRange}
                  onChange={(e) => setForm({ ...form, adBudgetRange: e.target.value })}
                >
                  <option value="none">Not running ads yet</option>
                  <option value="Under PKR 15,000">Under PKR 15,000 / month</option>
                  <option value="PKR 15,000 - 30,000">PKR 15,000 - 30,000 / month</option>
                  <option value="PKR 30,000 - 75,000">PKR 30,000 - 75,000 / month</option>
                  <option value="PKR 75,000+">PKR 75,000+ / month</option>
                </Select>
              </Field>
            </>
          ) : null}

          {step === 4 ? (
            <>
              <h1 className="font-serif text-xl font-semibold text-navy">
                4. What are your biggest challenges?
              </h1>
              <p className="text-sm text-muted">
                Select all that apply. Your growth roadmap is tailored directly from these answers.
              </p>
              <div className="space-y-2">
                {CHALLENGES.map((item) => {
                  const selected = form.challenges.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleInArray('challenges', item.id)}
                      className={clsx(
                        'flex min-h-[44px] w-full items-center justify-between rounded border px-3.5 py-2 text-left text-sm font-medium',
                        selected
                          ? 'border-bronze bg-bronze-soft text-navy'
                          : 'border-mist bg-surface text-ink hover:bg-mist-50',
                      )}
                    >
                      <span>{item.label}</span>
                      <span className="text-xs">{selected ? 'Selected' : 'Select'}</span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : null}

          {step === 5 ? (
            <>
              <h1 className="font-serif text-xl font-semibold text-navy">
                5. Goals & Services of Interest
              </h1>
              <div className="space-y-2">
                <p className="text-sm font-medium text-ink">Primary goals</p>
                {GOALS.map((g) => {
                  const selected = form.goals.includes(g.id);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => toggleInArray('goals', g.id)}
                      className={clsx(
                        'flex min-h-[44px] w-full items-center justify-between rounded border px-3.5 py-2 text-left text-sm',
                        selected
                          ? 'border-bronze bg-bronze-soft font-medium text-navy'
                          : 'border-mist bg-surface text-ink hover:bg-mist-50',
                      )}
                    >
                      <span>{g.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="space-y-2 pt-2">
                <p className="text-sm font-medium text-ink">Services you want help with</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {services.map((svc) => {
                    const selected = form.interestedServices.includes(svc.slug);
                    return (
                      <button
                        key={svc.slug}
                        type="button"
                        onClick={() => toggleInArray('interestedServices', svc.slug)}
                        className={clsx(
                          'min-h-[44px] rounded border px-3 py-2 text-left text-sm',
                          selected
                            ? 'border-bronze bg-bronze-soft font-medium text-navy'
                            : 'border-mist bg-surface text-ink hover:bg-mist-50',
                        )}
                      >
                        {svc.nameEn}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : null}

          {step === 6 ? (
            <>
              <h1 className="font-serif text-xl font-semibold text-navy">6. Preferences</h1>
              <Field label="Preferred Language" htmlFor="language">
                <Select
                  id="language"
                  value={form.language}
                  onChange={(e) =>
                    setForm({ ...form, language: e.target.value === 'UR' ? 'UR' : 'EN' })
                  }
                >
                  <option value="EN">English</option>
                  <option value="UR">Urdu (اردو)</option>
                </Select>
              </Field>
              <Field label="Preferred Contact Time" htmlFor="preferredContactTime">
                <Select
                  id="preferredContactTime"
                  value={form.preferredContactTime}
                  onChange={(e) => setForm({ ...form, preferredContactTime: e.target.value })}
                >
                  <option value="10:00 AM - 1:00 PM">Morning (10:00 AM - 1:00 PM)</option>
                  <option value="2:00 PM - 5:00 PM">Afternoon (2:00 PM - 5:00 PM)</option>
                  <option value="6:00 PM - 8:30 PM">Evening (6:00 PM - 8:30 PM)</option>
                </Select>
              </Field>
              <Field
                label="Owner Gender (optional — internal analytics only, never shown publicly)"
                htmlFor="ownerGender"
              >
                <Select
                  id="ownerGender"
                  value={form.ownerGender}
                  onChange={(e) => setForm({ ...form, ownerGender: e.target.value })}
                >
                  <option value="">Prefer not to say</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                </Select>
              </Field>
            </>
          ) : null}

          {error ? (
            <p role="alert" className="rounded border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger">
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-between gap-3 border-t border-mist pt-4">
            <Button
              variant="secondary"
              disabled={step === 1 || saving}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              Back
            </Button>
            <Button variant="primary" disabled={saving} onClick={handleNext}>
              {saving
                ? 'Saving...'
                : step === 6
                  ? 'Generate My Growth Roadmap'
                  : 'Save & Continue'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
