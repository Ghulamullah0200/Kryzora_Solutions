import Link from 'next/link';
import {
  Bell,
  Calendar,
  CreditCard,
  FileCheck2,
  Megaphone,
  Package,
  Settings,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { requireOwnerWorkspace } from '@/lib/owner-context';
import { Card, CardContent } from '@/components/ui/card';

export const dynamic = 'force-dynamic';

const LINKS = [
  { href: '/dashboard/deliverables', label: 'Deliverables & Approvals', icon: FileCheck2 },
  { href: '/dashboard/content', label: 'Content Calendar', icon: Calendar },
  { href: '/dashboard/ads', label: 'Meta Ads & Results', icon: Megaphone },
  { href: '/dashboard/products', label: 'Products & Evaluations', icon: ShoppingBag },
  { href: '/dashboard/suppliers', label: 'Suppliers', icon: Truck },
  { href: '/dashboard/orders', label: 'Orders & Delivery', icon: Package },
  { href: '/dashboard/billing', label: 'Billing & Invoices', icon: CreditCard },
  { href: '/dashboard/notifications', label: 'Notifications', icon: Bell },
  { href: '/dashboard/settings', label: 'Settings & Feedback', icon: Settings },
];

export default async function MorePage() {
  await requireOwnerWorkspace();

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-2xl font-semibold text-navy">All Tools</h1>
      <div className="grid gap-3 sm:grid-cols-2">
        {LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href}>
              <Card className="hover:border-bronze">
                <CardContent className="flex min-h-[56px] items-center gap-3 p-4">
                  <Icon className="h-5 w-5 text-bronze" strokeWidth={1.5} />
                  <span className="font-medium text-navy">{item.label}</span>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
