import NextAuth, { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { prisma } from './prisma';
import { loginSchema } from './validation';
import { checkRateLimit } from './ratelimit';
import { authConfig, type SessionUser } from './auth.config';

class BlockedAccountError extends CredentialsSignin {
  code = 'account_blocked';
}

class RateLimitedError extends CredentialsSignin {
  code = 'rate_limited';
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: 'Credentials',
      credentials: {
        identifier: { label: 'Email or phone', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const identifier = parsed.data.identifier.trim();
        const normalizedEmail = identifier.toLowerCase();

        const rl = await checkRateLimit({
          key: `login:${normalizedEmail}`,
          limit: 12,
          windowSeconds: 600,
        });
        if (!rl.success) {
          throw new RateLimitedError();
        }

        const user = await prisma.user.findFirst({
          where: {
            OR: [{ email: normalizedEmail }, { phone: identifier }],
          },
          include: {
            businessProfile: {
              select: { id: true },
            },
          },
        });

        if (!user) return null;

        const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!valid) return null;

        if (user.status === 'BLOCKED') {
          throw new BlockedAccountError();
        }

        const sessionUser: SessionUser = {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          language: user.language,
          businessId: user.businessProfile?.id ?? null,
          specialty: user.specialty,
        };

        return sessionUser as never;
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt(params) {
      const token = await authConfig.callbacks!.jwt!(params);
      // Sync live account status & businessId from Postgres on server requests
      if (token && token.id && !params.user) {
        try {
          const fresh = await prisma.user.findUnique({
            where: { id: String(token.id) },
            select: {
              name: true,
              role: true,
              status: true,
              language: true,
              specialty: true,
              businessProfile: { select: { id: true } },
            },
          });
          if (fresh) {
            token.name = fresh.name;
            token.role = fresh.role;
            token.status = fresh.status;
            token.language = fresh.language;
            token.specialty = fresh.specialty;
            token.businessId = fresh.businessProfile?.id ?? null;
          }
        } catch {
          // Ignore transient DB lookup failures
        }
      }
      return token;
    },
  },
});
