'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2 } from 'lucide-react';
import { contactFormSchema } from '@/lib/validation';
import { submitContactAction } from '@/actions/auth-actions';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';

type ContactValues = z.infer<typeof contactFormSchema>;

export function ContactForm() {
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      subject: 'BECOME_CLIENT',
      websiteHoneypot: '',
    },
  });

  const onSubmit = async (values: ContactValues) => {
    setServerError(null);
    const res = await submitContactAction(values);
    if (!res.ok) {
      setServerError(res.error ?? 'Failed to send message');
      return;
    }
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <Card>
        <CardContent className="space-y-3 py-8 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-success" strokeWidth={1.5} />
          <h2 className="font-serif text-xl font-semibold text-navy">Message received</h2>
          <p className="text-sm text-muted">
            Thank you for reaching out to Kryzora Solutions. Our team will review your inquiry
            shortly.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Honeypot field hidden from users */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="websiteHoneypot">Website</label>
            <input id="websiteHoneypot" type="text" tabIndex={-1} {...register('websiteHoneypot')} />
          </div>

          <Field label="Full Name" htmlFor="name" error={errors.name?.message}>
            <Input id="name" placeholder="Your name" {...register('name')} />
          </Field>

          <Field
            label="Email or Phone Number"
            htmlFor="contactInfo"
            error={errors.contactInfo?.message}
          >
            <Input
              id="contactInfo"
              placeholder="name@example.com or +92 300 0000000"
              {...register('contactInfo')}
            />
          </Field>

          <Field label="Subject" htmlFor="subject" error={errors.subject?.message}>
            <Select id="subject" {...register('subject')}>
              <option value="BECOME_CLIENT">Become a client</option>
              <option value="GENERAL">General</option>
              <option value="PARTNERSHIP">Partnership</option>
              <option value="SUPPORT">Support</option>
            </Select>
          </Field>

          <Field label="Message" htmlFor="message" error={errors.message?.message}>
            <Textarea
              id="message"
              placeholder="Tell us about your business and what support you are looking for..."
              {...register('message')}
            />
          </Field>

          {serverError ? (
            <p role="alert" className="text-sm font-medium text-danger">
              {serverError}
            </p>
          ) : null}

          <Button type="submit" variant="primary" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Sending...' : 'Send Message'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
