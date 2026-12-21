import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { AREA_LOGIN, CMS_HOME, CMS_LOGIN, CMS_ROOT, areaForPath, isLegacyCmsPath, isSection } from '@/lib/access/routes';
import {
  CMS_HOST_SHARED_PATHS,
  CMS_PUBLIC_HOME,
  CMS_PUBLIC_LOGIN,
  cmsHostFor,
  isCmsHost,
  mainHostFor,
  toCmsInternalPath,
  toCmsPublicPath,
} from '@/lib/access/cms-host';

async function sessionUser(req: NextRequest, respond: () => NextResponse) {
  let res = respond();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => req.cookies.set(name, value));
          res = respond();
          cookiesToSet.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { user, res };
}

function redirectKeepingCookies(target: URL, res: NextResponse) {
  const redirect = NextResponse.redirect(target);
  res.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

function urlOnHost(req: NextRequest, host: string, pathWithSearch: string) {
  return new URL(pathWithSearch, `${req.nextUrl.protocol}//${host}`);
}

function requestHost(req: NextRequest) {
  return req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? req.nextUrl.host;
}

async function cmsHostProxy(req: NextRequest, host: string) {
  const { pathname, search } = req.nextUrl;

  if (pathname === '/') return NextResponse.redirect(new URL(CMS_PUBLIC_HOME, req.url));
  if (isSection(pathname, CMS_ROOT)) {
    return NextResponse.redirect(new URL(toCmsPublicPath(pathname) + search, req.url));
  }
  if (CMS_HOST_SHARED_PATHS.some((path) => isSection(pathname, path))) return NextResponse.next();

  const internal = toCmsInternalPath(pathname);
  if (!internal) return NextResponse.redirect(urlOnHost(req, mainHostFor(host), pathname + search));

  if (isLegacyCmsPath(internal)) return NextResponse.redirect(new URL(CMS_PUBLIC_HOME, req.url));

  const target = new URL(internal + search, req.url);
  if (internal === CMS_LOGIN) return NextResponse.rewrite(target);

  const { user, res } = await sessionUser(req, () => NextResponse.rewrite(target, { request: req }));
  if (!user) {
    const login = new URL(CMS_PUBLIC_LOGIN, req.url);
    login.searchParams.set('redirect', pathname);
    return redirectKeepingCookies(login, res);
  }
  return res;
}

export async function proxy(req: NextRequest) {
  const host = requestHost(req);
  if (isCmsHost(host)) return cmsHostProxy(req, host);

  const { pathname, search } = req.nextUrl;
  const cmsHost = cmsHostFor(host);

  if (isLegacyCmsPath(pathname)) {
    return NextResponse.redirect(cmsHost ? urlOnHost(req, cmsHost, CMS_PUBLIC_HOME) : new URL(CMS_HOME, req.url));
  }

  if (cmsHost && isSection(pathname, CMS_ROOT)) {
    return NextResponse.redirect(urlOnHost(req, cmsHost, toCmsPublicPath(pathname) + search));
  }

  const area = areaForPath(pathname);
  if (!area) {
    const headers = new Headers(req.headers);
    headers.set('x-pathname', pathname);
    return NextResponse.next({ request: { headers } });
  }

  const { user, res } = await sessionUser(req, () => NextResponse.next({ request: req }));
  if (!user) {
    const login = new URL(AREA_LOGIN[area], req.url);
    login.searchParams.set('redirect', pathname);
    return redirectKeepingCookies(login, res);
  }
  return res;
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/cms/:path*',
    '/((?!api|ingest|_next/static|_next/image|favicon\\.ico|.*\\.(?:png|jpe?g|gif|webp|avif|svg|ico|mp4|webm|txt|xml|json|webmanifest|woff2?|ttf|css|js|map|pdf)$).*)',
  ],
};
