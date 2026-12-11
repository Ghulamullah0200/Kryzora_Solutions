'use server';

import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { addMinutes } from 'date-fns';
import { prisma } from '@/lib/prisma';
import { checkRateLimit } from '@/lib/ratelimit';
import { sendTransactionalEmail } from '@/lib/email';
import {
  contactFormSchema,
  forgotPasswordSchema,
  registerSchema,
  resetPasswordSchema,
} from '@/lib/validation';
import { signOut } from '@/lib/auth';

export async function registerAction(input: {
  name: string;
  identifier: string;
  password: string;
  language?: 'EN' | 'UR';
}): Promise<{ ok: boolean; error?: string }> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid registration details' };
  }

  const identifier = parsed.data.identifier.trim();
  const isEmail = identifier.includes('@');
  const email = isEmail ? identifier.toLowerCase() : null;
  const phone = isEmail ? null : identifier;

  const rl = await checkRateLimit({
    key: `register:${email ?? phone}`,
    limit: 6,
    windowSeconds: 900,
  });
  if (!rl.success) {
    return { ok: false, error: 'Too many registration attempts. Please try again later.' };
  }

  const existing = await prisma.user.findFirst({
    where: email ? { email } : { phone: phone! },
    select: { id: true },
  });
  if (existing) {
    return { ok: false, error: 'An account with this email or phone already exists.' };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  await prisma.user.create({
    data: {
      name: parsed.data.name,
      email,
      phone,
      passwordHash,
      role: 'BUSINESS_OWNER',
      status: 'ACTIVE',
      language: parsed.data.language,
    },
  });

  return { ok: true };
}

export async function forgotPasswordAction(input: {
  identifier: string;
}): Promise<{ ok: boolean; error?: string; devResetUrl?: string }> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Enter a valid email or phone' };
  }

  const identifier = parsed.data.identifier.trim();
  const rl = await checkRateLimit({
    key: `forgot:${identifier.toLowerCase()}`,
    limit: 5,
    windowSeconds: 900,
  });
  if (!rl.success) {
    return { ok: false, error: 'Too many reset requests. Please wait 15 minutes.' };
  }

  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: identifier.toLowerCase() }, { phone: identifier }],
    },
    select: { id: true, email: true, name: true },
  });

  if (user) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: addMinutes(new Date(), 30),
      },
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const resetUrl = `${appUrl}/reset-password?token=${rawToken}`;

    if (user.email) {
      await sendTransactionalEmail({
        to: user.email,
        subject: 'Reset your Kryzora Solutions password',
        text: `Hello ${user.name},\n\nUse this link within 30 minutes to set a new password:\n${resetUrl}\n\nIf you did not request this, you can safely ignore this message.`,
      });
    } else {
      console.info('[PASSWORD RESET MOCK FOR PHONE USER]', { userId: user.id, resetUrl });
    }
  }

  // Always return generic success to avoid account enumeration
  return { ok: true };
}

export async function resetPasswordAction(input: {
  token: string;
  password: string;
}): Promise<{ ok: boolean; error?: string }> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' };
  }

  const tokenHash = crypto.createHash('sha256').update(parsed.data.token).digest('hex');
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
  });

  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return { ok: false, error: 'This reset link has expired or has already been used.' };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
  ]);

  return { ok: true };
}

export async function submitContactAction(input: {
  name: string;
  contactInfo: string;
  subject: 'GENERAL' | 'BECOME_CLIENT' | 'PARTNERSHIP' | 'SUPPORT';
  message: string;
  websiteHoneypot?: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (input.websiteHoneypot && input.websiteHoneypot.length > 0) {
    // Honeypot triggered: silently succeed without storing spam
    return { ok: true };
  }

  const parsed = contactFormSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid contact submission' };
  }

  const rl = await checkRateLimit({
    key: `contact:${parsed.data.contactInfo.toLowerCase()}`,
    limit: 5,
    windowSeconds: 900,
  });
  if (!rl.success) {
    return { ok: false, error: 'Too many inquiries sent. Please wait a few minutes.' };
  }

  await prisma.contactMessage.create({
    data: {
      name: parsed.data.name,
      contactInfo: parsed.data.contactInfo,
      subject: parsed.data.subject,
      message: parsed.data.message,
    },
  });

  const notifyTo = process.env.CONTACT_NOTIFY_EMAIL;
  if (notifyTo) {
    await sendTransactionalEmail({
      to: notifyTo,
      subject: `[Kryzora Contact] ${parsed.data.subject} from ${parsed.data.name}`,
      text: `Name: ${parsed.data.name}\nContact: ${parsed.data.contactInfo}\nSubject: ${parsed.data.subject}\n\n${parsed.data.message}`,
    });
  }

  return { ok: true };
}

export async function logoutAction() {
  await signOut({ redirectTo: '/login' });
}
