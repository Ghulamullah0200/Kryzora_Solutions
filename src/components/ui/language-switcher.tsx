'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { Globe } from 'lucide-react';
import { clsx } from 'clsx';

export function LanguageSwitcher({ inverted = false }: { inverted?: boolean }) {
  const locale = useLocale();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const nextLocale = locale === 'ur' ? 'en' : 'ur';

  const handleToggle = () => {
    startTransition(async () => {
      await fetch('/api/locale', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locale: nextLocale }),
      });
      router.refresh();
    });
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={isPending}
      className={clsx(
        'inline-flex min-h-[40px] items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-medium transition-colors',
        inverted
          ? 'border-white/25 text-white hover:bg-white/10'
          : 'border-mist bg-surface text-ink hover:bg-mist-50',
      )}
      aria-label={locale === 'ur' ? 'Switch to English' : 'Switch to Urdu'}
    >
      <Globe className="h-3.5 w-3.5" strokeWidth={1.5} />
      <span>{locale === 'ur' ? 'EN' : 'اردو'}</span>
    </button>
  );
}
