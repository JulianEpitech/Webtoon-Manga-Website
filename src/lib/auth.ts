import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, UserSession } from '@/types';

const DEV_FALLBACK_JWT_SECRET = 'rimu-scans-dev-secret';

function getJwtSecret(): string | null {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0) {
    return process.env.JWT_SECRET;
  }

  // Never run with a hard-coded secret in production.
  if (process.env.NODE_ENV === 'production') {
    console.error('[auth] Missing JWT_SECRET in production');
    return null;
  }

  return DEV_FALLBACK_JWT_SECRET;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}

export function generateToken(user: User): string {
  const secret = getJwtSecret();
  if (!secret) {
    throw new Error('JWT_SECRET is required');
  }

  const payload: UserSession = {
    id: user.id,
    username: user.username,
    email: user.email,
    avatar: user.avatar,
    role: user.role,
  };
  return jwt.sign(payload, secret, { expiresIn: '7d' });
}

export function verifyToken(token: string): UserSession | null {
  try {
    const secret = getJwtSecret();
    if (!secret) return null;
    return jwt.verify(token, secret) as UserSession;
  } catch {
    return null;
  }
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}
