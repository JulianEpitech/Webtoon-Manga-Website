import { NextRequest, NextResponse } from 'next/server';
import { getUserByEmail, getUserByUsername, createUser } from '@/lib/db-prisma';
import { hashPassword, generateToken } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const { username, email, password } = await request.json();

    if (!username || !email || !password) {
      return NextResponse.json(
        { error: 'Tous les champs sont requis' },
        { status: 400 }
      );
    }

    if (username.length < 3) {
      return NextResponse.json(
        { error: 'Le nom d\'utilisateur doit faire au moins 3 caracteres' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Le mot de passe doit faire au moins 6 caracteres' },
        { status: 400 }
      );
    }

    const existingEmail = await getUserByEmail(email.toLowerCase());
    if (existingEmail) {
      return NextResponse.json(
        { error: 'Cet email est deja utilise' },
        { status: 400 }
      );
    }

    const existingUsername = await getUserByUsername(username);
    if (existingUsername) {
      return NextResponse.json(
        { error: 'Ce nom d\'utilisateur est deja pris' },
        { status: 400 }
      );
    }

    const hashedPassword = await hashPassword(password);

    const newUser = await createUser({
      username,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: 'user',
    });

    // Convert Prisma UserRole to string for generateToken
    const userForToken = {
      id: newUser.id,
      username: newUser.username,
      email: newUser.email,
      password: newUser.password,
      avatar: newUser.avatar || undefined,
      role: newUser.role === 'ADMIN' ? 'admin' as const : 'user' as const,
      createdAt: newUser.createdAt.toISOString(),
      updatedAt: newUser.updatedAt.toISOString(),
    };

    const token = generateToken(userForToken);

    return NextResponse.json({
      token,
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        avatar: newUser.avatar,
        role: userForToken.role,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
