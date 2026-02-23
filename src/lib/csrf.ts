import { cookies } from 'next/headers';
import crypto from 'crypto';

const CSRF_TOKEN_NAME = 'csrf-token';
const CSRF_HEADER_NAME = 'x-csrf-token';

/**
 * Génère un token CSRF cryptographiquement sécurisé
 */
export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Définit un token CSRF dans les cookies
 */
export async function setCsrfToken(): Promise<string> {
  const token = generateCsrfToken();
  const cookieStore = await cookies();

  cookieStore.set(CSRF_TOKEN_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 60 * 60 * 24, // 24 heures
  });

  return token;
}

/**
 * Récupère le token CSRF depuis les cookies
 */
export async function getCsrfToken(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(CSRF_TOKEN_NAME)?.value;
}

/**
 * Valide le token CSRF
 * Compare le token du cookie avec celui du header
 */
export async function validateCsrfToken(headerToken: string | null): Promise<boolean> {
  if (!headerToken) {
    return false;
  }

  const cookieToken = await getCsrfToken();

  if (!cookieToken) {
    return false;
  }

  // Comparaison timing-safe pour éviter les attaques par timing
  try {
    return crypto.timingSafeEqual(
      Buffer.from(cookieToken),
      Buffer.from(headerToken)
    );
  } catch {
    return false;
  }
}

/**
 * Middleware helper pour vérifier le CSRF sur les mutations (POST, PUT, DELETE, PATCH)
 */
export async function requireCsrfToken(
  request: Request
): Promise<{ valid: boolean; error?: string }> {
  const method = request.method.toUpperCase();

  // Les méthodes GET et HEAD ne nécessitent pas de vérification CSRF
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return { valid: true };
  }

  const headerToken = request.headers.get(CSRF_HEADER_NAME);
  const isValid = await validateCsrfToken(headerToken);

  if (!isValid) {
    return { valid: false, error: 'Token CSRF invalide ou manquant' };
  }

  return { valid: true };
}

/**
 * Utilitaire côté client pour récupérer le token CSRF à inclure dans les requêtes
 * À utiliser dans un hook React ou une fonction utilitaire côté client
 */
export function getCsrfTokenFromMeta(): string | null {
  if (typeof document === 'undefined') return null;
  const meta = document.querySelector('meta[name="csrf-token"]');
  return meta?.getAttribute('content') || null;
}
