import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';

async function getTokenFromRequest(request: NextRequest): Promise<string | null> {
  const authHeader = request.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice('Bearer '.length).trim() || null;
  }

  try {
    const cookieStore = await cookies();
    return cookieStore.get('auth-token')?.value || null;
  } catch {
    return null;
  }
}

export async function requireUser(request: NextRequest) {
  const token = await getTokenFromRequest(request);
  if (!token) return null;

  const user = verifyToken(token);
  if (!user?.id) return null;

  return user;
}

export async function requireAdmin(request: NextRequest) {
  const user = await requireUser(request);
  if (!user) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { role: true },
  });

  if (dbUser?.role !== 'ADMIN') return null;

  return user;
}
