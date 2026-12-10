import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_HINT_COOKIE, loginUrl, routes } from "@/shared/config";
import { routing } from "@/shared/i18n";

/** Rewrites /orders to /<locale>/orders internally, by the language cookie (never in the URL). */
const handleI18nRouting = createMiddleware(routing);

/**
 * Optimistic auth check (Next.js 16 Proxy, formerly Middleware): a browser with no session
 * marker cookie is sent to the login page before any panel page is rendered. The backend still
 * checks the token on every request; this only keeps signed-out visitors off panel pages.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname !== routes.login && !request.cookies.has(SESSION_HINT_COOKIE)) {
    return NextResponse.redirect(new URL(loginUrl(pathname + search), request.url));
  }
  return handleI18nRouting(request);
}

export const config = {
  // Every page, the login page included (it needs the language rewrite too); not /api (proxied
  // to the backend), Next.js assets or files with an extension (favicon.ico, images).
  matcher: ["/((?!api/|_next/|.*\\.[^/]+$).*)"],
};
