'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  Bell,
  Briefcase,
  Building2,
  Calendar,
  Compass,
  CreditCard,
  FileCheck2,
  Home,
  Inbox,
  LayoutGrid,
  LogOut,
  Megaphone,
  MessageSquare,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Users,
  Wrench,
} from 'lucide-react';
import { clsx } from 'clsx';
import type { AccountStatus, Role } from '@prisma/client';
import { BrandLogo } from '@/components/ui/logo';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { logoutAction } from '@/actions/auth-actions';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

export function AppShell({
  role,
  status,
  userName,
  unreadNotifications = 0,
  managingBusinessName,
  children,
}: {
  role: Role;
  status: AccountStatus;
  userName: string;
  unreadNotifications?: number;
  managingBusinessName?: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const t = useTranslations('nav');
  const tc = useTranslations('common');

  const ownerSidebar: NavItem[] = [
    { href: '/dashboard', label: t('dashboard'), icon: Home },
    { href: '/dashboard/roadmap', label: t('roadmap'), icon: Compass },
    { href: '/dashboard/services', label: t('services'), icon: Briefcase },
    { href: '/dashboard/deliverables', label: t('deliverables'), icon: FileCheck2 },
    { href: '/dashboard/messages', label: t('messages'), icon: MessageSquare },
    { href: '/dashboard/content', label: t('content'), icon: Calendar },
    { href: '/dashboard/ads', label: t('ads'), icon: Megaphone },
    { href: '/dashboard/products', label: t('products'), icon: ShoppingBag },
    { href: '/dashboard/suppliers', label: t('suppliers'), icon: Truck },
    { href: '/dashboard/orders', label: t('orders'), icon: Package },
    { href: '/dashboard/billing', label: t('billing'), icon: CreditCard },
    { href: '/dashboard/settings', label: t('settings'), icon: Settings },
  ];

  const focalSidebar: NavItem[] = [
    { href: '/focal', label: t('focalPortfolio'), icon: Building2 },
    { href: '/focal/queue', label: t('focalQueue'), icon: Inbox },
  ];

  const teamSidebar: NavItem[] = [{ href: '/team', label: t('teamTasks'), icon: Wrench }];

  const adminSidebar: NavItem[] = [
    { href: '/admin', label: t('adminOverview'), icon: LayoutGrid },
    { href: '/admin/businesses', label: t('adminBusinesses'), icon: Building2 },
    { href: '/admin/staff', label: t('adminStaff'), icon: Users },
    { href: '/admin/catalog', label: t('adminCatalog'), icon: Briefcase },
    { href: '/admin/inboxes', label: t('adminInboxes'), icon: Inbox },
    { href: '/admin/settings', label: t('adminSettings'), icon: Settings },
    { href: '/admin/audit', label: t('adminAudit'), icon: ShieldCheck },
  ];

  const sidebarItems =
    role === 'ADMIN'
      ? adminSidebar
      : role === 'FOCAL_PERSON'
        ? focalSidebar
        : role === 'TEAM_MEMBER'
          ? teamSidebar
          : ownerSidebar;

  const mobileTabs: NavItem[] =
    role === 'BUSINESS_OWNER'
      ? [
          { href: '/dashboard', label: t('home'), icon: Home },
          { href: '/dashboard/services', label: t('services'), icon: Briefcase },
          { href: '/dashboard/messages', label: t('messages'), icon: MessageSquare },
          { href: '/dashboard/roadmap', label: t('roadmap'), icon: Compass },
          { href: '/dashboard/more', label: t('more'), icon: LayoutGrid },
        ]
      : sidebarItems.slice(0, 5);

  const isActive = (href: string) =>
    href === '/dashboard' || href === '/focal' || href === '/team' || href === '/admin'
      ? pathname === href
      : pathname.startsWith(href);

  return (
    <div className="flex min-h-screen bg-page">
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-e border-mist bg-navy text-white lg:flex">
        <div className="border-b border-navy-800 px-5 py-4">
          <BrandLogo href="/" inverted />
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Workspace">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  'flex min-h-[44px] items-center gap-3 rounded px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-bronze text-white'
                    : 'text-mist-100 hover:bg-navy-800 hover:text-white',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-navy-800 p-4">
          <p className="truncate text-xs font-medium text-mist-100">{userName}</p>
          <p className="text-[11px] text-mist-200/80">{role.replace('_', ' ')}</p>
          <form action={logoutAction} className="mt-3">
            <button
              type="submit"
              className="flex min-h-[40px] w-full items-center gap-2 rounded border border-white/20 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>{t('logout')}</span>
            </button>
          </form>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        <header className="sticky top-0 z-30 border-b border-mist bg-surface px-4 py-3 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 lg:hidden">
              <BrandLogo href="/" compact />
              <span className="font-serif text-sm font-semibold text-navy">Kryzora Hub</span>
            </div>
            <div className="hidden text-sm text-muted lg:block">
              <span className="font-medium text-navy">{userName}</span>
            </div>
            <div className="flex items-center gap-2">
              <LanguageSwitcher />
              {role === 'BUSINESS_OWNER' ? (
                <Link
                  href="/dashboard/notifications"
                  className="relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-mist bg-surface text-navy hover:bg-mist-50"
                  aria-label={t('notifications')}
                >
                  <Bell className="h-4 w-4" strokeWidth={1.5} />
                  {unreadNotifications > 0 ? (
                    <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-bronze" />
                  ) : null}
                </Link>
              ) : null}
              <form action={logoutAction} className="lg:hidden">
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-mist bg-surface text-navy hover:bg-mist-50"
                  aria-label={t('logout')}
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </form>
            </div>
          </div>

          {managingBusinessName ? (
            <div className="mt-2 rounded border border-bronze/40 bg-bronze-soft px-3 py-1.5 text-xs font-medium text-navy">
              {tc('managingOnBehalf')}: <span className="font-semibold">{managingBusinessName}</span>
            </div>
          ) : null}

          {status === 'RESTRICTED' ? (
            <div className="mt-2 rounded border border-warning/40 bg-warning-soft px-3 py-2 text-xs font-medium text-warning">
              {tc('restrictedBanner')}
            </div>
          ) : null}
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 sm:py-6">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 flex border-t border-mist bg-surface lg:hidden"
        aria-label="Mobile Navigation"
      >
        {mobileTabs.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                'flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium',
                active ? 'text-bronze' : 'text-muted hover:text-navy',
              )}
            >
              <Icon className="h-5 w-5" strokeWidth={1.5} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
