import Link from 'next/link';
import { PublicShell } from '@/components/layout/public-shell';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function AboutPage() {
  return (
    <PublicShell>
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <h1 className="font-serif text-3xl font-semibold text-navy">About Kryzora Solutions</h1>
        <p className="mt-3 text-base leading-relaxed text-muted">
          Innovate | Build | Scale — Kryzora Solutions exists for solo founders and home-based
          businesses selling through Instagram, WhatsApp groups, and lean storefronts.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <Card>
            <CardContent className="space-y-2 p-5">
              <h2 className="font-serif text-lg font-semibold text-navy">Why One Focal Person?</h2>
              <p className="text-sm leading-relaxed text-muted">
                Founders should not have to manage five separate freelancers, print shops, and
                courier agents while fulfilling customer orders from their phone. Your Focal Person
                coordinates every specialist and updates one clear dashboard.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-2 p-5">
              <h2 className="font-serif text-lg font-semibold text-navy">Designed for Access</h2>
              <p className="text-sm leading-relaxed text-muted">
                Many small brand owners — including women managing businesses from home — prefer
                organized remote workflows over daily market visits. Everything from shoots to
                supplier negotiation and ad reporting runs transparently inside Kryzora Hub.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/register">
            <Button variant="primary">Register Your Business</Button>
          </Link>
          <Link href="/contact">
            <Button variant="secondary">Contact Us</Button>
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}
