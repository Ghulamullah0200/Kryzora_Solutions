import { getRequestConfig } from 'next-intl/server';
import { cookies } from 'next/headers';
import { auth } from '@/lib/auth';

export type AppLocale = 'en' | 'ur';

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get('kryzora_locale')?.value;
  let locale: AppLocale = cookieLocale === 'ur' ? 'ur' : 'en';

  if (!cookieLocale) {
    try {
      const session = await auth();
      const userLang = (session?.user as { language?: string } | undefined)?.language;
      if (userLang === 'UR') {
        locale = 'ur';
      }
    } catch {
      // Ignore auth lookup errors during static/build phases
    }
  }

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
