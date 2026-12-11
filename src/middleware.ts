import NextAuth from 'next-auth';
import { NextResponse } from 'next/server';
import { authConfig, type SessionUser } from '@/lib/auth.config';

const { auth } = NextAuth(authConfig);

const ROLE_HOME: Record<string, string> = {
  ADMIN: '/admin',
  FOCAL_PERSON: '/focal',
  TEAM_MEMBER: '/team',
  BUSINESS_OWNER: '/dashboard',
};

export default auth((req) => {
  const { nextUrl } = req;
  const pathname = nextUrl.pathname;
  const user = req.auth?.user as unknown as SessionUser | undefined;

  const isOwnerArea = pathname.startsWith('/dashboard') || pathname.startsWith('/onboarding');
  const isFocalArea = pathname.startsWith('/focal');
  const isTeamArea = pathname.startsWith('/team');
  const isAdminArea = pathname.startsWith('/admin');
  const isProtected = isOwnerArea || isFocalArea || isTeamArea || isAdminArea;

  if (isProtected && !user) {
    const loginUrl = new URL('/login', nextUrl);
    loginUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isProtected && user?.status === 'BLOCKED') {
    return NextResponse.redirect(new URL('/login?error=blocked', nextUrl));
  }

  if (user) {
    if (isAdminArea && user.role !== 'ADMIN') {
      return NextResponse.redirect(new URL(ROLE_HOME[user.role] ?? '/dashboard', nextUrl));
    }
    if (isFocalArea && user.role !== 'FOCAL_PERSON' && user.role !== 'ADMIN') {
      return NextResponse.redirect(new URL(ROLE_HOME[user.role] ?? '/dashboard', nextUrl));
    }
    if (isTeamArea && user.role !== 'TEAM_MEMBER' && user.role !== 'ADMIN') {
      return NextResponse.redirect(new URL(ROLE_HOME[user.role] ?? '/dashboard', nextUrl));
    }
    if (isOwnerArea && user.role !== 'BUSINESS_OWNER' && user.role !== 'ADMIN') {
      return NextResponse.redirect(new URL(ROLE_HOME[user.role] ?? '/focal', nextUrl));
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/onboarding/:path*',
    '/focal/:path*',
    '/team/:path*',
    '/admin/:path*',
  ],
};
