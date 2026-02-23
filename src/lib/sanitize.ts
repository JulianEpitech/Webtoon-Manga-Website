import DOMPurify from 'isomorphic-dompurify';

/**
 * Configuration de sanitization pour le contenu HTML
 * Permet uniquement les balises et attributs sûrs
 */
const ALLOWED_TAGS = [
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'p', 'br', 'hr',
  'ul', 'ol', 'li',
  'strong', 'em', 'b', 'i', 'u', 's',
  'a', 'span', 'div',
  'blockquote', 'pre', 'code',
  'table', 'thead', 'tbody', 'tr', 'th', 'td',
];

const ALLOWED_ATTR = [
  'href', 'target', 'rel',
  'class', 'id',
  'style',
];

// Configuration pour les URLs autorisées dans les liens
const ALLOWED_URI_REGEXP = /^(?:(?:https?|mailto):|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i;

/**
 * Nettoie le contenu HTML pour éviter les attaques XSS
 * @param dirty - Le HTML potentiellement dangereux
 * @returns Le HTML nettoyé et sécurisé
 */
export function sanitizeHtml(dirty: string): string {
  if (!dirty) return '';

  return DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    ADD_ATTR: ['target'],
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur'],
    USE_PROFILES: { html: true },
  });
}

/**
 * Échappe les caractères HTML spéciaux pour afficher du texte brut
 * @param text - Le texte à échapper
 * @returns Le texte avec les caractères HTML échappés
 */
export function escapeHtml(text: string): string {
  if (!text) return '';

  const htmlEscapes: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };

  return text.replace(/[&<>"']/g, (char) => htmlEscapes[char] || char);
}

/**
 * Nettoie une URL pour éviter les attaques de type javascript:
 * @param url - L'URL à valider
 * @returns L'URL nettoyée ou une chaîne vide si dangereuse
 */
export function sanitizeUrl(url: string): string {
  if (!url) return '';

  const trimmedUrl = url.trim().toLowerCase();

  // Bloquer les protocoles dangereux
  if (
    trimmedUrl.startsWith('javascript:') ||
    trimmedUrl.startsWith('data:') ||
    trimmedUrl.startsWith('vbscript:')
  ) {
    return '';
  }

  return url;
}
