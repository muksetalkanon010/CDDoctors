import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const AUTH_COOKIE_NAME = 'healthbd_session';

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const sessionToken = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const doctorToken = request.cookies.get('cddoctor_session')?.value;

  // Allow admin login page directly without falling through to patient redirect
  if (pathname === '/admin/login') {
    return NextResponse.next();
  }

  // 1. Admin routes
  if (pathname.startsWith('/admin')) {
    if (!sessionToken) {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('next', pathname + search);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  // 2. Hospital dashboard routes
  if (pathname.startsWith('/hospital/dashboard')) {
    if (!sessionToken) {
      const loginUrl = new URL('/hospital/login', request.url);
      loginUrl.searchParams.set('next', pathname + search);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  // 3. Doctor dashboard / prescription / assistant routes
  if (
    pathname.startsWith('/doctor/dashboard') ||
    pathname.startsWith('/doctor/prescription') ||
    pathname.startsWith('/doctor/assistant')
  ) {
    if (!doctorToken && !sessionToken) {
      const loginUrl = new URL('/doctor/login', request.url);
      loginUrl.searchParams.set('next', pathname + search);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  // 4. Patient & Health Feed protected routes
  if (!sessionToken) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname + search);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin',
    '/admin/:path*',
    '/hospital/dashboard',
    '/hospital/dashboard/:path*',
    '/doctor/dashboard',
    '/doctor/dashboard/:path*',
    '/doctor/prescription',
    '/doctor/prescription/:path*',
    '/doctor/assistant',
    '/doctor/assistant/:path*',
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
