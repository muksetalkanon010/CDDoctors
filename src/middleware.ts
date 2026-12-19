import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const AUTH_COOKIE_NAME = 'healthbd_session';

export function middleware(request: NextRequest) {
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;

  if (!token) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/patient/med-schedule',
    '/patient/med-schedule/:path*',
    '/patient/vault',
    '/patient/vault/:path*',
    '/patient/scanner',
    '/patient/scanner/:path*',
    '/health-tips',
    '/health-tips/:path*',
  ],
};
