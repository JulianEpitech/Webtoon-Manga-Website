import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// NOTE: Rate limiting géré par Cloudflare

// ==================== SECURITY HEADERS ====================
function addSecurityHeaders(response: NextResponse): NextResponse {
  // Protection contre le clickjacking
  response.headers.set('X-Frame-Options', 'DENY');

  // Protection XSS du navigateur
  response.headers.set('X-XSS-Protection', '1; mode=block');

  // Empêcher le sniffing MIME
  response.headers.set('X-Content-Type-Options', 'nosniff');

  // Referrer Policy
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

  // Permissions Policy (anciennement Feature Policy)
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), interest-cohort=()'
  );

  // Content Security Policy - adapté pour Next.js
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https: http:",
    "connect-src 'self' https: wss:",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
  response.headers.set('Content-Security-Policy', csp);

  // HSTS (HTTP Strict Transport Security) - uniquement en production
  if (process.env.NODE_ENV === 'production') {
    response.headers.set(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains'
    );
  }

  return response;
}

// ==================== MIDDLEWARE ====================
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Routes à exclure du middleware
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/static') ||
    pathname.includes('.') // fichiers statiques
  ) {
    return NextResponse.next();
  }

  // Ajouter les security headers à toutes les routes
  const response = NextResponse.next();
  return addSecurityHeaders(response);
}

// Configuration des routes à matcher
export const config = {
  matcher: [
    /*
     * Match toutes les routes sauf:
     * - _next/static (fichiers statiques)
     * - _next/image (optimisation d'images)
     * - favicon.ico (favicon)
     * - fichiers avec extension (images, etc.)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)',
  ],
};
