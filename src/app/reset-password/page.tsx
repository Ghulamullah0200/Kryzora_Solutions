'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { resetPasswordSchema } from '@/lib/validation';
import { resetPasswordAction } from '@/actions/auth-actions';
import { BrandLogo } from '@/components/ui/logo';
import { Card, CardContent } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

type Values = z.infer<typeof resetPasswordSchema>;

function ResetPasswordForm() {
  const t = useTranslations('auth');
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [done, setDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token },
  });

  const onSubmit = async (values: Values) => {
    setErrorMsg(null);
    const res = await resetPasswordAction(values);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Reset failed');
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
            <h1 className="font-serif text-2xl font-semibold text-navy">{t('resetTitle')}</h1>
            {done ? (
              <div className="space-y-4">
                <p className="rounded border border-success/30 bg-success-soft p-3 text-sm text-success">
                  Password updated successfully. You can now sign in.
                </p>
                <Link href="/login" className="block">
                  <Button variant="primary" className="w-full">
                    Go to Sign In
                  </Button>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <input type="hidden" {...register('token')} />
                <Field label="New Password" htmlFor="password" error={errors.password?.message}>
                  <Input id="password" type="password" {...register('password')} />
                </Field>
                {errorMsg ? <p className="text-sm text-danger">{errorMsg}</p> : null}
                <Button type="submit" variant="primary" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? '...' : 'Update Password'}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-page" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
