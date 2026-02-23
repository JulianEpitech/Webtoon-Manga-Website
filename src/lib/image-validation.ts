/**
 * Image validation utilities
 * Validates file type using both MIME type and magic bytes for security
 */

// Magic bytes signatures for allowed image types
const MAGIC_BYTES = {
  jpeg: [
    [0xFF, 0xD8, 0xFF, 0xE0], // JFIF
    [0xFF, 0xD8, 0xFF, 0xE1], // EXIF
    [0xFF, 0xD8, 0xFF, 0xE2], // ICC Profile
    [0xFF, 0xD8, 0xFF, 0xE8], // SPIFF
    [0xFF, 0xD8, 0xFF, 0xDB], // Raw JPEG
    [0xFF, 0xD8, 0xFF, 0xEE], // Adobe JPEG
  ],
  png: [
    [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A], // PNG signature
  ],
  gif: [
    [0x47, 0x49, 0x46, 0x38, 0x37, 0x61], // GIF87a
    [0x47, 0x49, 0x46, 0x38, 0x39, 0x61], // GIF89a
  ],
};

// Allowed MIME types
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/gif'];

// File size limits (in bytes)
export const FILE_SIZE_LIMITS = {
  classic: 100 * 1024 * 1024, // 100MB for classic/regular accounts
  premium: 200 * 1024 * 1024, // 200MB for premium accounts
  admin: 500 * 1024 * 1024,   // 500MB for admin uploads
};

export interface ImageValidationResult {
  valid: boolean;
  error?: string;
  detectedType?: 'jpeg' | 'png' | 'gif';
}

/**
 * Check if the buffer starts with any of the given signatures
 */
function matchesMagicBytes(buffer: Uint8Array, signatures: number[][]): boolean {
  return signatures.some(signature => {
    if (buffer.length < signature.length) return false;
    return signature.every((byte, index) => buffer[index] === byte);
  });
}

/**
 * Detect image type from magic bytes
 */
function detectImageType(buffer: Uint8Array): 'jpeg' | 'png' | 'gif' | null {
  if (matchesMagicBytes(buffer, MAGIC_BYTES.jpeg)) return 'jpeg';
  if (matchesMagicBytes(buffer, MAGIC_BYTES.png)) return 'png';
  if (matchesMagicBytes(buffer, MAGIC_BYTES.gif)) return 'gif';
  return null;
}

/**
 * Validate MIME type against allowed types
 */
function isAllowedMimeType(mimeType: string): boolean {
  return ALLOWED_MIME_TYPES.includes(mimeType.toLowerCase());
}

/**
 * Check if MIME type matches detected type from magic bytes
 */
function mimeMatchesDetectedType(mimeType: string, detectedType: 'jpeg' | 'png' | 'gif'): boolean {
  const mimeToType: Record<string, string> = {
    'image/jpeg': 'jpeg',
    'image/png': 'png',
    'image/gif': 'gif',
  };
  return mimeToType[mimeType.toLowerCase()] === detectedType;
}

/**
 * Validate an image file for security
 * Checks both MIME type and magic bytes to prevent malicious file uploads
 *
 * @param file - The File object to validate
 * @param maxSize - Maximum file size in bytes (optional)
 * @returns Validation result with error message if invalid
 */
export async function validateImageFile(
  file: File,
  maxSize?: number
): Promise<ImageValidationResult> {
  // Check MIME type first
  if (!isAllowedMimeType(file.type)) {
    return {
      valid: false,
      error: `Type de fichier non autorisé: ${file.type}. Seuls JPEG, PNG et GIF sont acceptés.`,
    };
  }

  // Check file size if limit provided
  if (maxSize && file.size > maxSize) {
    const maxSizeMB = Math.round(maxSize / (1024 * 1024));
    return {
      valid: false,
      error: `Fichier trop volumineux. Taille maximum: ${maxSizeMB}MB`,
    };
  }

  // Read first bytes to check magic bytes
  const buffer = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const detectedType = detectImageType(buffer);

  // Check if we could detect a valid image type from magic bytes
  if (!detectedType) {
    return {
      valid: false,
      error: 'Format de fichier invalide. Le contenu ne correspond pas à une image JPEG, PNG ou GIF.',
    };
  }

  // Verify that MIME type matches the detected type
  if (!mimeMatchesDetectedType(file.type, detectedType)) {
    return {
      valid: false,
      error: `Le type MIME (${file.type}) ne correspond pas au contenu réel du fichier (${detectedType}).`,
    };
  }

  return {
    valid: true,
    detectedType,
  };
}

/**
 * Validate image buffer directly (for cases where you already have the buffer)
 */
export function validateImageBuffer(
  buffer: Buffer | Uint8Array,
  mimeType: string,
  maxSize?: number
): ImageValidationResult {
  // Check MIME type
  if (!isAllowedMimeType(mimeType)) {
    return {
      valid: false,
      error: `Type de fichier non autorisé: ${mimeType}. Seuls JPEG, PNG et GIF sont acceptés.`,
    };
  }

  // Check file size
  if (maxSize && buffer.length > maxSize) {
    const maxSizeMB = Math.round(maxSize / (1024 * 1024));
    return {
      valid: false,
      error: `Fichier trop volumineux. Taille maximum: ${maxSizeMB}MB`,
    };
  }

  // Check magic bytes
  const uint8Array = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const detectedType = detectImageType(uint8Array);

  if (!detectedType) {
    return {
      valid: false,
      error: 'Format de fichier invalide. Le contenu ne correspond pas à une image JPEG, PNG ou GIF.',
    };
  }

  // Verify MIME matches detected type
  if (!mimeMatchesDetectedType(mimeType, detectedType)) {
    return {
      valid: false,
      error: `Le type MIME (${mimeType}) ne correspond pas au contenu réel du fichier (${detectedType}).`,
    };
  }

  return {
    valid: true,
    detectedType,
  };
}
