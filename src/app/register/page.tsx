'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { useLocale, useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { registerSchema } from '@/lib/validation';
import { registerAction } from '@/actions/auth-actions';
import { BrandLogo } from '@/components/ui/logo';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { Card, CardContent } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const t = useTranslations('auth');
  const locale = useLocale();
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      language: locale === 'ur' ? 'UR' : 'EN',
    },
  });

  const onSubmit = async (values: RegisterValues) => {
    setServerError(null);
    const res = await registerAction({
      name: values.name,
      identifier: values.identifier,
      password: values.password,
      language: locale === 'ur' ? 'UR' : 'EN',
    });

    if (!res.ok) {
      setServerError(res.error ?? 'Could not create account.');
      return;
    }

    const signInRes = await signIn('credentials', {
      identifier: values.identifier,
      password: values.password,
      redirect: false,
    });

    if (signInRes?.error) {
      router.push('/login?registered=1');
      return;
    }

    router.push('/onboarding');
    router.refresh();
  };

  return (
    <div className="flex min-h-screen flex-col bg-page px-4 py-8">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <BrandLogo />
        <LanguageSwitcher />
      </div>

      <div className="mx-auto my-auto w-full max-w-md py-8">
        <Card>
          <CardContent className="space-y-5 p-6">
            <div>
              <h1 className="font-serif text-2xl font-semibold text-navy">{t('registerTitle')}</h1>
              <p className="mt-1 text-sm text-muted">{t('registerSubtitle')}</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <Field label={t('name')} htmlFor="name" error={errors.name?.message}>
                <Input id="name" autoComplete="name" placeholder="Fatima Ali" {...register('name')} />
              </Field>

              <Field
                label={t('identifier')}
                htmlFor="identifier"
                error={errors.identifier?.message}
              >
                <Input
                  id="identifier"
                  autoComplete="email"
                  placeholder="name@example.com or +923001234567"
                  {...register('identifier')}
                />
              </Field>

              <Field
                label={t('password')}
                htmlFor="password"
                hint="Minimum 8 characters"
                error={errors.password?.message}
              >
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  {...register('password')}
                />
              </Field>

              {serverError ? (
                <p role="alert" className="rounded border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger">
                  {serverError}
                </p>
              ) : null}

              <Button type="submit" variant="primary" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? '...' : t('registerButton')}
              </Button>
            </form>

            <p className="border-t border-mist pt-4 text-center text-sm text-muted">
              {t('hasAccount')}{' '}
              <Link href="/login" className="font-medium text-bronze hover:underline">
                {t('signInButton')}
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
