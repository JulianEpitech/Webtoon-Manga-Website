import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { UserSession } from '@/types';

/**
 * Résultat de la vérification d'authentification admin
 */
export interface AdminAuthResult {
  isAuthenticated: boolean;
  isAdmin: boolean;
  user: UserSession | null;
  error?: string;
}

/**
 * Vérifie si l'utilisateur est authentifié et est un admin
 * Utiliser dans les routes API admin
 */
export async function checkAdminAuth(): Promise<AdminAuthResult> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth-token')?.value;

    if (!token) {
      return {
        isAuthenticated: false,
        isAdmin: false,
        user: null,
        error: 'Non authentifié - Token manquant',
      };
    }

    const user = verifyToken(token);

    if (!user) {
      return {
        isAuthenticated: false,
        isAdmin: false,
        user: null,
        error: 'Token invalide ou expiré',
      };
    }

    if (user.role !== 'admin') {
      return {
        isAuthenticated: true,
        isAdmin: false,
        user,
        error: 'Accès réservé aux administrateurs',
      };
    }

    return {
      isAuthenticated: true,
      isAdmin: true,
      user,
    };
  } catch (error) {
    console.error('[AdminAuth] Erreur:', error);
    return {
      isAuthenticated: false,
      isAdmin: false,
      user: null,
      error: 'Erreur lors de la vérification d\'authentification',
    };
  }
}

/**
 * Helper pour retourner une réponse 401/403 standardisée
 */
export function unauthorizedResponse(error: string = 'Non autorisé'): NextResponse {
  return NextResponse.json(
    { error, success: false },
    { status: 401 }
  );
}

/**
 * Helper pour retourner une réponse 403 (authentifié mais pas admin)
 */
export function forbiddenResponse(error: string = 'Accès interdit'): NextResponse {
  return NextResponse.json(
    { error, success: false },
    { status: 403 }
  );
}

/**
 * Wrapper pour protéger une route API admin
 * Usage:
 * export async function POST(request: NextRequest) {
 *   return withAdminAuth(request, async (user) => {
 *     // Votre code ici
 *     return NextResponse.json({ success: true });
 *   });
 * }
 */
export async function withAdminAuth(
  request: Request,
  handler: (user: UserSession, request: Request) => Promise<NextResponse>
): Promise<NextResponse> {
  const authResult = await checkAdminAuth();

  if (!authResult.isAuthenticated) {
    return unauthorizedResponse(authResult.error);
  }

  if (!authResult.isAdmin) {
    return forbiddenResponse(authResult.error);
  }

  return handler(authResult.user!, request);
}
