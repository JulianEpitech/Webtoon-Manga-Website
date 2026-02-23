/**
 * Code secret pour la connexion admin
 *
 * CHANGEZ CE CODE POUR SÉCURISER VOTRE PANNEAU ADMIN
 *
 * Pour changer le code, modifiez simplement la valeur ci-dessous
 */

export const ADMIN_SECRET_CODE = 'pizzableu';

/**
 * Vérifie si le code secret fourni est correct
 */
export function verifyAdminSecretCode(code: string): boolean {
  return code === ADMIN_SECRET_CODE;
}
