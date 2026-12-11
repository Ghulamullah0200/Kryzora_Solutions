import { PublicShell } from '@/components/layout/public-shell';
import { Card, CardContent } from '@/components/ui/card';

export default function PrivacyPage() {
  return (
    <PublicShell>
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <h1 className="font-serif text-3xl font-semibold text-navy">Privacy Policy</h1>
        <Card className="mt-6">
          <CardContent className="space-y-4 text-sm leading-relaxed text-ink">
            <p>
              Kryzora Solutions collects only the information needed to onboard your business,
              generate your growth roadmap, deliver requested services, and communicate through your
              assigned Focal Person.
            </p>
            <p>
              <strong>Tenant Isolation:</strong> Your business profile, suppliers, orders, ad
              metrics, invoices, and messages are private to your business account and authorized
              Kryzora staff assigned to support you. Optional demographic fields collected during
              onboarding are used strictly for internal aggregate analytics and are never shown
              publicly.
            </p>
            <p>
              <strong>Security:</strong> Passwords are stored using bcrypt hashing, sessions use
              httpOnly cookies, and uploaded files are scanned for allowed formats and size limits.
            </p>
          </CardContent>
        </Card>
      </section>
    </PublicShell>
  );
}
