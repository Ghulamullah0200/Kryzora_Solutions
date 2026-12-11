import { PublicShell } from '@/components/layout/public-shell';
import { Card, CardContent } from '@/components/ui/card';

export default function TermsPage() {
  return (
    <PublicShell>
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <h1 className="font-serif text-3xl font-semibold text-navy">Terms of Service</h1>
        <Card className="mt-6">
          <CardContent className="space-y-4 text-sm leading-relaxed text-ink">
            <p>
              By registering on Kryzora Solutions Business Hub, you agree to provide accurate
              business and order information and maintain the confidentiality of your login
              credentials.
            </p>
            <p>
              <strong>Quotes & Deliverables:</strong> Work begins once a service quote is
              explicitly accepted. Each deliverable includes up to the agreed revision rounds
              (default 3 rounds) tracked transparently inside your Approvals tab.
            </p>
            <p>
              <strong>Invoices & Payments:</strong> Invoices issued through Kryzora Hub follow the
              payment instructions displayed on your Billing page. Payment confirmations are
              verified manually by Kryzora staff in this MVP release.
            </p>
          </CardContent>
        </Card>
      </section>
    </PublicShell>
  );
}
