import fs from 'fs';
import path from 'path';
import { User, Comment, Manga } from '@/types';

const DATA_DIR = path.join(process.cwd(), 'src/data');

// Users
export function getUsers(): User[] {
  const filePath = path.join(DATA_DIR, 'users.json');
  const data = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(data);
}

export function saveUsers(users: User[]): void {
  const filePath = path.join(DATA_DIR, 'users.json');
  fs.writeFileSync(filePath, JSON.stringify(users, null, 2));
}

export function getUserById(id: string): User | undefined {
  return getUsers().find(u => u.id === id);
}

export function getUserByEmail(email: string): User | undefined {
  return getUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
}

export function getUserByUsername(username: string): User | undefined {
  return getUsers().find(u => u.username.toLowerCase() === username.toLowerCase());
}

// Comments
export function getComments(): Comment[] {
  const filePath = path.join(DATA_DIR, 'comments.json');
  const data = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(data);
}

export function saveComments(comments: Comment[]): void {
  const filePath = path.join(DATA_DIR, 'comments.json');
  fs.writeFileSync(filePath, JSON.stringify(comments, null, 2));
}

// Mangas
export function getMangas(): Manga[] {
  const filePath = path.join(DATA_DIR, 'manga.json');
  const data = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(data);
}

export function saveMangas(mangas: Manga[]): void {
  const filePath = path.join(DATA_DIR, 'manga.json');
  fs.writeFileSync(filePath, JSON.stringify(mangas, null, 2));
}

export function getMangaBySlug(slug: string): Manga | undefined {
  return getMangas().find(m => m.slug === slug);
}
