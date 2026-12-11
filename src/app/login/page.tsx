'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { loginSchema } from '@/lib/validation';
import { BrandLogo } from '@/components/ui/logo';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { Card, CardContent } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

type LoginValues = z.infer<typeof loginSchema>;

function LoginForm() {
  const t = useTranslations('auth');
  const router = useRouter();
  const searchParams = useSearchParams();
  const blockedParam = searchParams.get('error') === 'blocked';
  const genericAuthError = searchParams.get('error');
  const registeredParam = searchParams.get('registered') === '1';

  const [errorMsg, setErrorMsg] = useState<string | null>(
    blockedParam
      ? t('accountBlocked')
      : genericAuthError && genericAuthError !== 'blocked'
        ? t('invalidCredentials')
        : null,
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginValues) => {
    setErrorMsg(null);
    const res = await signIn('credentials', {
      identifier: values.identifier,
      password: values.password,
      redirect: false,
    });

    if (!res || res.error) {
      if (res?.code === 'account_blocked') {
        setErrorMsg(t('accountBlocked'));
      } else if (res?.code === 'rate_limited') {
        setErrorMsg(t('rateLimited'));
      } else {
        setErrorMsg(t('invalidCredentials'));
      }
      return;
    }

    const callbackUrl = searchParams.get('callbackUrl');
    router.push(callbackUrl && callbackUrl.startsWith('/') ? callbackUrl : '/post-login');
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
              <h1 className="font-serif text-2xl font-semibold text-navy">{t('loginTitle')}</h1>
              <p className="mt-1 text-sm text-muted">{t('loginSubtitle')}</p>
            </div>

            {registeredParam ? (
              <div className="rounded border border-success/30 bg-success-soft px-3 py-2 text-sm text-success">
                Account created. Sign in below to set up your business profile.
              </div>
            ) : null}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <Field
                label={t('identifier')}
                htmlFor="identifier"
                error={errors.identifier?.message}
              >
                <Input
                  id="identifier"
                  autoComplete="username"
                  placeholder="owner@business.com or +92..."
                  {...register('identifier')}
                />
              </Field>

              <Field label={t('password')} htmlFor="password" error={errors.password?.message}>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  {...register('password')}
                />
              </Field>

              <div className="flex items-center justify-end">
                <Link href="/forgot-password" className="text-xs font-medium text-bronze hover:underline">
                  {t('forgotLink')}
                </Link>
              </div>

              {errorMsg ? (
                <p role="alert" className="rounded border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger">
                  {errorMsg}
                </p>
              ) : null}

              <Button type="submit" variant="primary" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? '...' : t('signInButton')}
              </Button>
            </form>

            <p className="border-t border-mist pt-4 text-center text-sm text-muted">
              {t('noAccount')}{' '}
              <Link href="/register" className="font-medium text-bronze hover:underline">
                {t('registerButton')}
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-page" />}>
      <LoginForm />
    </Suspense>
  );
}
