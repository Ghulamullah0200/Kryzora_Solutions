'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { forgotPasswordSchema } from '@/lib/validation';
import { forgotPasswordAction } from '@/actions/auth-actions';
import { BrandLogo } from '@/components/ui/logo';
import { Card, CardContent } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

type Values = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const t = useTranslations('auth');
  const [done, setDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (values: Values) => {
    setErrorMsg(null);
    const res = await forgotPasswordAction(values);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Failed to process request');
      return;
    }
    setDone(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-page px-4 py-8">
      <div className="mx-auto w-full max-w-md">
        <BrandLogo />
      </div>

      <div className="mx-auto my-auto w-full max-w-md py-8">
        <Card>
          <CardContent className="space-y-4 p-6">
            <h1 className="font-serif text-2xl font-semibold text-navy">{t('forgotTitle')}</h1>
            <p className="text-sm text-muted">{t('forgotSubtitle')}</p>

            {done ? (
              <div className="rounded border border-success/30 bg-success-soft p-4 text-sm text-success">
                If an account matches that email or phone, a 30-minute reset link has been issued.
                Check your inbox (or server logs when email is in mock mode).
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <Field
                  label={t('identifier')}
                  htmlFor="identifier"
                  error={errors.identifier?.message}
                >
                  <Input id="identifier" {...register('identifier')} />
                </Field>
                {errorMsg ? <p className="text-sm text-danger">{errorMsg}</p> : null}
                <Button type="submit" variant="primary" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? '...' : 'Send Reset Link'}
                </Button>
              </form>
            )}

            <div className="pt-2 text-center">
              <Link href="/login" className="text-sm font-medium text-bronze hover:underline">
                Back to Sign In
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
