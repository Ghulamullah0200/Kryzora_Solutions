import type { NextAuthConfig } from 'next-auth';
import type { AccountStatus, Language, Role, TeamSpecialty } from '@prisma/client';

export interface SessionUser {
  id: string;
  name: string;
  email?: string | null;
  role: Role;
  status: AccountStatus;
  language: Language;
  businessId?: string | null;
  specialty?: TeamSpecialty | null;
}

export const authConfig: NextAuthConfig = {
  trustHost: true,
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: '/login',
    error: '/login',
  },
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60,
  },
  cookies: {
    sessionToken: {
      name:
        process.env.NODE_ENV === 'production'
          ? '__Secure-kryzora.session-token'
          : 'kryzora.session-token',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
      },
    },
  },
  providers: [],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        const u = user as unknown as SessionUser;
        token.id = u.id;
        token.role = u.role;
        token.status = u.status;
        token.language = u.language;
        token.businessId = u.businessId ?? null;
        token.specialty = u.specialty ?? null;
      }
      if (trigger === 'update' && session) {
        const s = session as Partial<SessionUser>;
        if (s.language) token.language = s.language;
        if (s.businessId !== undefined) token.businessId = s.businessId;
        if (s.name) token.name = s.name;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        const u = session.user as unknown as SessionUser;
        u.id = String(token.id ?? '');
        u.role = (token.role as Role) ?? 'BUSINESS_OWNER';
        u.status = (token.status as AccountStatus) ?? 'ACTIVE';
        u.language = (token.language as Language) ?? 'EN';
        u.businessId = (token.businessId as string | null) ?? null;
        u.specialty = (token.specialty as TeamSpecialty | null) ?? null;
      }
      return session;
    },
  },
};
