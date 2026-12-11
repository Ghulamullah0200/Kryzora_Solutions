import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { BrandLogo } from '@/components/ui/logo';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { Button } from '@/components/ui/button';
import { getCurrentUser } from '@/lib/auth-helpers';
import { getHomeRouteForRole } from '@/lib/auth-helpers';

export async function PublicShell({ children }: { children: React.ReactNode }) {
  const t = await getTranslations('nav');
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-screen flex-col bg-page">
      <header className="sticky top-0 z-40 border-b border-navy-800 bg-navy text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <BrandLogo href="/" inverted />

          <nav className="hidden items-center gap-6 text-sm font-medium md:flex" aria-label="Primary">
            <Link href="/services" className="text-mist-100 hover:text-white">
              {t('services')}
            </Link>
            <Link href="/packages" className="text-mist-100 hover:text-white">
              {t('packages')}
            </Link>
            <Link href="/about" className="text-mist-100 hover:text-white">
              {t('about')}
            </Link>
            <Link href="/contact" className="text-mist-100 hover:text-white">
              {t('contact')}
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <LanguageSwitcher inverted />
            {user ? (
              <Link href={getHomeRouteForRole(user.role)}>
                <Button variant="primary" size="sm">
                  {t('dashboard')}
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login" className="hidden sm:inline-block">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="border border-white/25 text-white hover:bg-white/10"
                  >
                    {t('login')}
                  </Button>
                </Link>
                <Link href="/register">
                  <Button variant="primary" size="sm">
                    {t('register')}
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-4 overflow-x-auto border-t border-navy-800 px-4 py-2 text-xs font-medium md:hidden">
          <Link href="/services" className="whitespace-nowrap text-mist-100 hover:text-white">
            {t('services')}
          </Link>
          <Link href="/packages" className="whitespace-nowrap text-mist-100 hover:text-white">
            {t('packages')}
          </Link>
          <Link href="/about" className="whitespace-nowrap text-mist-100 hover:text-white">
            {t('about')}
          </Link>
          <Link href="/contact" className="whitespace-nowrap text-mist-100 hover:text-white">
            {t('contact')}
          </Link>
          {!user ? (
            <Link href="/login" className="whitespace-nowrap text-mist-100 hover:text-white">
              {t('login')}
            </Link>
          ) : null}
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-mist bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 py-8 sm:flex-row sm:items-center sm:px-6">
          <div>
            <p className="font-serif text-base font-semibold text-navy">
              Kryzora Solutions Business Hub
            </p>
            <p className="mt-1 text-xs text-muted">Innovate | Build | Scale</p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-sm text-muted">
            <Link href="/services" className="hover:text-navy">
              {t('services')}
            </Link>
            <Link href="/packages" className="hover:text-navy">
              {t('packages')}
            </Link>
            <Link href="/about" className="hover:text-navy">
              {t('about')}
            </Link>
            <Link href="/privacy" className="hover:text-navy">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-navy">
              Terms
            </Link>
            <Link href="/contact" className="font-medium text-bronze hover:underline">
              {t('contact')}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
