import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import routers from '@/constants/router.constant';

const privateRoutes = Object.values(routers)
  .filter((route) => route.private === true)
  .map((route) => new RegExp(`^${route.pattern.replace(/:[^/]+/g, '[^/]+')}$`));

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('SESSION')?.value;

  const isPrivateRoute = privateRoutes.some((regex) => regex.test(pathname));

  if (isPrivateRoute && !token) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
