'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updatePackageAction, upsertServiceAction } from '@/actions/staff-actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';

export interface AdminServiceDTO {
  id: string;
  slug: string;
  nameEn: string;
  nameUr: string;
  descriptionEn: string;
  descriptionUr: string;
  typicalTimeline: string;
  defaultPriceNote: string;
  sortOrder: number;
  active: boolean;
}

export interface AdminPackageDTO {
  id: string;
  nameEn: string;
  priceMonthly: number;
  descriptionEn: string;
  active: boolean;
}

export function AdminCatalogClient({
  services,
  packages,
}: {
  services: AdminServiceDTO[];
  packages: AdminPackageDTO[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [slug, setSlug] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [descEn, setDescEn] = useState('');
  const [timeline, setTimeline] = useState('7 days');
  const [priceNote, setPriceNote] = useState('From PKR 15,000');

  const [pkgPrices, setPkgPrices] = useState<Record<string, string>>(
    Object.fromEntries(packages.map((p) => [p.id, String(p.priceMonthly)])),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-navy">Services & Packages</h1>
        <p className="mt-1 text-sm text-muted">
          Manage the public and dashboard service catalog and monthly package tiers.
        </p>
      </div>

      {/* Packages */}
      <div className="grid gap-4 md:grid-cols-3">
        {packages.map((p) => (
          <Card key={p.id}>
            <CardHeader>
              <CardTitle>{p.nameEn}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Field label="Monthly Price (PKR)">
                <Input
                  type="number"
                  value={pkgPrices[p.id] ?? ''}
                  onChange={(e) =>
                    setPkgPrices((prev) => ({ ...prev, [p.id]: e.target.value }))
                  }
                />
              </Field>
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  const res = await updatePackageAction({
                    id: p.id,
                    priceMonthly: Number(pkgPrices[p.id] ?? p.priceMonthly),
                    descriptionEn: p.descriptionEn,
                    active: p.active,
                  });
                  toast({
                    title: res.ok ? 'Package updated' : 'Failed',
                    tone: res.ok ? 'success' : 'danger',
                  });
                  if (res.ok) router.refresh();
                }}
              >
                Save Package
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Add Service</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await upsertServiceAction({
                  slug,
                  nameEn,
                  nameUr: nameEn,
                  descriptionEn: descEn,
                  descriptionUr: descEn,
                  typicalTimeline: timeline,
                  defaultPriceNote: priceNote,
                  sortOrder: services.length + 1,
                  active: true,
                });
                if (res.ok) {
                  setSlug('');
                  setNameEn('');
                  setDescEn('');
                  toast({ title: 'Service added', tone: 'success' });
                  router.refresh();
                } else {
                  toast({ title: 'Failed', description: res.error, tone: 'danger' });
                }
              }}
              className="space-y-3"
            >
              <Field label="Slug" htmlFor="svcSlug">
                <Input
                  id="svcSlug"
                  required
                  placeholder="custom-packaging"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                />
              </Field>
              <Field label="Name (English)" htmlFor="svcName">
                <Input
                  id="svcName"
                  required
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                />
              </Field>
              <Field label="Description" htmlFor="svcDesc">
                <Textarea
                  id="svcDesc"
                  required
                  value={descEn}
                  onChange={(e) => setDescEn(e.target.value)}
                />
              </Field>
              <Field label="Typical Timeline" htmlFor="svcTime">
                <Input
                  id="svcTime"
                  required
                  value={timeline}
                  onChange={(e) => setTimeline(e.target.value)}
                />
              </Field>
              <Field label="Default Price Note" htmlFor="svcPrice">
                <Input
                  id="svcPrice"
                  required
                  value={priceNote}
                  onChange={(e) => setPriceNote(e.target.value)}
                />
              </Field>
              <Button type="submit" variant="primary" className="w-full">
                Add Service
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Service Catalog ({services.length})</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-mist p-0">
            {services.map((s) => (
              <div
                key={s.id}
                className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-semibold text-navy">
                    {s.sortOrder}. {s.nameEn}{' '}
                    {!s.active ? <span className="text-xs text-danger">(Inactive)</span> : null}
                  </p>
                  <p className="text-xs text-muted">
                    {s.typicalTimeline} &middot; {s.defaultPriceNote}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={async () => {
                    await upsertServiceAction({ ...s, active: !s.active });
                    router.refresh();
                  }}
                >
                  {s.active ? 'Disable' : 'Enable'}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
