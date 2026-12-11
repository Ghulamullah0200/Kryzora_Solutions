import { prisma } from '@/lib/prisma';
import { PublicShell } from '@/components/layout/public-shell';
import { ContactForm } from '@/components/public/contact-form';
import { Card, CardContent } from '@/components/ui/card';

export const dynamic = 'force-dynamic';

export default async function ContactPage() {
  let setting: {
    showPublicContact: boolean;
    publicWhatsapp: string | null;
    publicEmail: string | null;
  } | null = null;

  try {
    setting = await prisma.siteSetting.findUnique({
      where: { id: 'default' },
      select: {
        showPublicContact: true,
        publicWhatsapp: true,
        publicEmail: true,
      },
    });
  } catch {
    setting = null;
  }

  return (
    <PublicShell>
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="mb-6 max-w-2xl">
          <h1 className="font-serif text-3xl font-semibold text-navy">Contact Us</h1>
          <p className="mt-2 text-sm text-muted sm:text-base">
            Have questions about onboarding your business, custom services, or partnerships? Send us
            a message below.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="md:col-span-2">
            <ContactForm />
          </div>
          <div className="space-y-4">
            <Card>
              <CardContent className="space-y-2 p-5 text-sm">
                <h2 className="font-serif text-base font-semibold text-navy">Response Window</h2>
                <p className="text-muted">
                  All inquiries go directly into the Kryzora Admin inbox and are reviewed within one
                  business day.
                </p>
              </CardContent>
            </Card>
            {setting?.showPublicContact && (setting.publicEmail || setting.publicWhatsapp) ? (
              <Card>
                <CardContent className="space-y-2 p-5 text-sm">
                  <h2 className="font-serif text-base font-semibold text-navy">Direct Channels</h2>
                  {setting.publicEmail ? (
                    <p className="text-ink">
                      <span className="text-muted">Support Email: </span>
                      {setting.publicEmail}
                    </p>
                  ) : null}
                  {setting.publicWhatsapp ? (
                    <p className="text-ink">
                      <span className="text-muted">WhatsApp: </span>
                      {setting.publicWhatsapp}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
