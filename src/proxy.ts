import { NextResponse, type NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const COOKIE = 'orvane_session';

/**
 * Filtre grossier des routes protégées (redirection rapide).
 * L'autorisation réelle est revérifiée côté serveur à chaque page / action (requireUser, requireAdmin, assertAdmin).
 */
export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const token = req.cookies.get(COOKIE)?.value;
  let role: string | undefined;
  if (token && process.env.AUTH_SECRET) {
    try {
      const { payload } = await jwtVerify(token, new TextEncoder().encode(process.env.AUTH_SECRET), { algorithms: ['HS256'] });
      role = String(payload.role ?? '');
    } catch { /* jeton invalide */ }
  }
  if (!role) {
    const url = req.nextUrl.clone();
    url.pathname = '/connexion';
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  if (pathname.startsWith('/admin') && role !== 'ADMIN') {
    const url = req.nextUrl.clone();
    url.pathname = '/compte';
    url.search = '?acces=refuse';
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ['/compte/:path*', '/admin/:path*'] };
