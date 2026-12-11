import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Sans, IBM_Plex_Serif, Noto_Naskh_Arabic } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { ToastProviderWrapper } from '@/components/ui/toast';
import { SwRegister } from '@/components/pwa/sw-register';
import './globals.css';

const ibmPlexSerif = IBM_Plex_Serif({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-serif',
  display: 'swap',
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const notoNaskhArabic = Noto_Naskh_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-urdu',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Kryzora Solutions Business Hub',
    template: '%s | Kryzora Solutions',
  },
  description:
    'Innovate | Build | Scale — Dedicated growth partner for small and home-based businesses.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Kryzora Hub',
  },
};

export const viewport: Viewport = {
  themeColor: '#0A1330',
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const messages = await getMessages();
  const dir = locale === 'ur' ? 'rtl' : 'ltr';

  return (
    <html
      lang={locale}
      dir={dir}
      className={`${ibmPlexSerif.variable} ${ibmPlexSans.variable} ${notoNaskhArabic.variable}`}
    >
      <body className="min-h-screen bg-page font-sans text-ink antialiased">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ToastProviderWrapper>
            {children}
            <SwRegister />
          </ToastProviderWrapper>
        </NextIntlClientProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
